import { test } from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../src/lib/catalog";
import { allowsMultiple, catalogCategories, categoryPresentation } from "../src/lib/catalog-rules";
import { selectServices, snapshot, totalBase, totalDuration } from "../src/lib/domain";
import { withServiceQuantity } from "../src/lib/service-quantity";
import { catalogCreateSchema } from "../src/lib/validation";
import { encodeDatabase, decodeDatabase } from "../src/server/supabase-codec";
import { encodeTables, decodeTables } from "../src/server/sheets-codec";
import { randomUUID } from "node:crypto";

function fixture() {
  const state = initialState(true);
  state.categories!.push({ id: randomUUID(), name: "Masajes", selection: "multiple" });
  state.services.push({ id: "masaje", category: "Masajes", name: "Relajante", baseCOP: 30000, durationMin: 30, active: true, unit: { singular: "sesión", plural: "sesiones", max: 5 } }, { id: "facial", category: "Masajes", name: "Facial", baseCOP: 10000, durationMin: 20, active: true });
  return state;
}
test("catálogo dinámico: unidades, selección configurable y aislamiento de cantidades", () => {
  const state = fixture();
  const result = selectServices(state, ["masaje", "facial"], true, { masaje: 3 });
  assert.equal(totalBase(result), 100000); assert.equal(totalDuration(result), 110);
  assert.equal(result[0].name, "Relajante · 3 sesiones");
  assert.equal(allowsMultiple(state,"Polygel"),false); assert.equal(allowsMultiple(state,"Depilación"),true);
  for (const quantity of [0, -1, 1.5, 6, NaN]) assert.throws(() => selectServices(state,["masaje"],true,{masaje:quantity}));
  assert.throws(() => selectServices(state,["facial"],true,{facial:2}));
  assert.throws(() => selectServices(state,["masaje"],true,{facial:1}));
  state.categories!.find(c=>c.name==="Masajes")!.selection="single";
  assert.throws(() => selectServices(state,["masaje","facial"]));
});
test("catálogo dinámico: snapshots y codecs conservan unidad histórica, categorías y correo", () => {
  const state=fixture(), line=snapshot(selectServices(state,["masaje"],true,{masaje:3}))[0];
  state.services.find(s=>s.id==="masaje")!.unit!.max=1;
  state.services.find(s=>s.id==="masaje")!.baseCOP=99999;
  const changed=withServiceQuantity(line,4);
  assert.equal(changed.baseCOP,120000); assert.equal(changed.durationMin,120);
  assert.equal(changed.name,"Relajante · 4 sesiones"); assert.equal(line.quantity,3);
  const at="2026-12-25T15:00:00.000Z";
  state.appointments.push({ id:randomUUID(),key:randomUUID(),name:"Cliente QA",phone:"+573000000000",email:"qa@example.invalid",start:at,end:at,status:"confirmed",lines:[line],conflicts:[],googleEventId:"qa",createdAt:at,updatedAt:at });
  assert.deepEqual(decodeDatabase(encodeDatabase(state)),state);
  assert.deepEqual(decodeTables(encodeTables(state)),state);
  const old=encodeDatabase(initialState()); delete old.categories;
  assert.equal(catalogCategories(decodeDatabase(old)).length,8);
});
test("catálogo dinámico: wizard valida límites totales, campos y presentación genérica", () => {
  const input={type:"catalog-create",key:randomUUID(),category:{name:"Masajes",selection:"multiple"},service:{name:"Relajante",baseCOP:30000,durationMin:30,active:true,unit:{singular:"sesión",plural:"sesiones",max:5}}};
  assert(catalogCreateSchema.safeParse(input).success);
  assert(catalogCreateSchema.safeParse({...input,service:{...input.service,unit:{...input.service.unit,singular:"u"}}}).success);
  assert.equal(catalogCreateSchema.safeParse({...input,service:{...input.service,unit:{...input.service.unit,singular:" "}}}).success,false);
  for(const max of [0,1.5,21,1001]) assert.equal(catalogCreateSchema.safeParse({...input,service:{...input.service,unit:{...input.service.unit,max}}}).success,false);
  assert.equal(catalogCreateSchema.safeParse({...input,category:{...input.category,imageId:randomUUID()}}).success,false);
  assert.equal(categoryPresentation({id:"qa",name:"Masajes",selection:"single"}).image,"/images/services/generic.svg");
  assert.equal(categoryPresentation({id:"qa",name:"Masajes",selection:"single",imageId:"private-object"}).image,"/api/catalog-images/qa");
});
