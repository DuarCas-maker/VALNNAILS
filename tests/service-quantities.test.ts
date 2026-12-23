import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";
import { initialState } from "../src/lib/catalog";
import { selectServices, snapshot, slotsForDate } from "../src/lib/domain";
import { prepareAppointment, sameAppointment } from "../src/lib/admin-appointment";
import { bookingSchema } from "../src/lib/validation";
import { priceRange } from "../src/lib/format";
import { calendarEventContent } from "../src/server/calendar-event";
import { upgradedCatalog } from "../src/lib/catalog-upgrade";
import { encodeTables, decodeTables } from "../src/server/sheets-codec";

const now = DateTime.fromISO("2026-12-22T08:00:00-05:00");
function fixture() {
  const state = initialState(true);
  if (!state.services.some(s => s.id === "remiendos")) state.services.push({ id: "remiendos", category: "Remiendos" as never, name: "Por uña", baseCOP: 10000, durationMin: 10, active: true });
  return state;
}
function command(quantity = 3) {
  return { type: "appointment" as const, key: randomUUID(), name: "Cliente sintética", phone: "+9991234567", start: "2026-12-24T10:00:00-05:00", lines: [{ serviceId: "remiendos", employeeId: null, quantity }], reason: "Prueba de uñas" };
}
test("Polygel tiene cuatro opciones de 150 min con las bases y rangos confirmados", () => {
  const items = initialState(true).services.filter(s => s.category === "Polygel");
  assert.deepEqual(items.map(s => [s.name, s.baseCOP, s.durationMin]), [["Baño",100000,150],["Mantenimiento de baño",80000,150],["Montura",120000,150],["Mantenimiento montura",100000,150]]);
  assert.match(priceRange(items[1].baseCOP), /80\.000.*104\.000/);
});
test("cantidad de Remiendos escala precio, duración y nombre una sola vez", () => {
  const state = fixture();
  for (const quantity of [1,3,20]) {
    const selected = selectServices(state, ["remiendos"], true, { remiendos: quantity });
    const line = snapshot(selected)[0];
    assert.equal(line.quantity, quantity);
    assert.equal(line.baseCOP, quantity * 10000);
    assert.equal(line.durationMin, quantity * 10);
    assert.equal(line.name, quantity === 1 ? "1 uña" : `${quantity} uñas`);
  }
});
test("cantidades inválidas, cantidades sin servicio y multiplicación de otras categorías rechazan", () => {
  const state = fixture();
  for (const quantity of [0,-1,1.5,21,NaN])
    assert.throws(() => selectServices(state,["remiendos"],true,{remiendos:quantity}));
  assert.throws(() => selectServices(state,["rubber"],true,{remiendos:3}));
  assert.throws(() => selectServices(state,["rubber"],true,{rubber:3}));
});
test("editar Remiendos conserva tarifa histórica y la identidad del evento", () => {
  const state = fixture(), input = command();
  const first = prepareAppointment(state,input,randomUUID(),now);
  state.appointments.push(first);
  state.services.find(s=>s.id==="remiendos")!.baseCOP = 20000;
  const changed = prepareAppointment(state,{...input,id:first.id,lines:[{...input.lines[0],quantity:5}]},randomUUID(),now);
  assert.equal(changed.lines[0].baseCOP,50000);
  assert.equal(changed.lines[0].durationMin,50);
  assert.equal(changed.googleEventId,first.googleEventId);
  assert.equal(sameAppointment(first,input),true);
  assert.equal(sameAppointment(first,{...input,lines:[{...input.lines[0],quantity:5}]}),false);
  const content = calendarEventContent(changed);
  assert.match(content.description,/Remiendos · 5 uñas/);
  assert.match(content.description,/50\.000/);
});
test("slots usan todas las uñas al comprobar bloqueos", () => {
  const state = fixture();
  state.settings.blocks.push({id:"synthetic",date:"2026-12-24",start:"10:30",end:"11:00",label:"Bloqueo"});
  const short = slotsForDate(state,"2026-12-24",["remiendos"],now,{remiendos:1});
  const long = slotsForDate(state,"2026-12-24",["remiendos"],now,{remiendos:3});
  assert(short.some(s=>s.includes("10:00")));
  assert(!long.some(s=>s.includes("10:00")));
});
test("teléfono nacional público se normaliza a +57 y mapa de cantidades es estricto", () => {
  const input = {key:randomUUID(),name:"Cliente sintética",phone:"3000000000",email:"clienta@example.test",services:["remiendos"],start:command().start,consent:true as const,quantities:{remiendos:3}};
  const parsed = bookingSchema.parse(input);
  assert.equal(parsed.phone,"+573000000000");
  assert.equal(parsed.quantities?.remiendos,3);
  assert.equal(bookingSchema.safeParse({...input,quantities:{remiendos:21}}).success,false);
  assert.equal(bookingSchema.safeParse({...input,quantities:{rubber:3}}).success,false);
  for (const phone of ["1234567","300000000","30000000000","+57300000000"])
    assert.equal(bookingSchema.safeParse({...input,phone}).success,false);
  assert.equal(bookingSchema.parse({...input,phone:"+57 300 000 0000"}).phone,"+573000000000");
  assert.equal(bookingSchema.parse({...input,phone:"+9991234567"}).phone,"+9991234567");
});
test("catálogo previo se actualiza una vez y conserva snapshots y cantidades en Sheets", () => {
  const state=fixture(), item=prepareAppointment(state,command(),randomUUID(),now);
  state.appointments.push(item);
  state.services=state.services.filter(s=>!s.id.includes("mantenimiento-") && s.id!=="remiendos");
  state.services.find(s=>s.id==="polygel-bano")!.name="Baño o mantenimiento";
  const before=structuredClone(state.appointments);
  state.services=upgradedCatalog(state)!;
  assert.equal(state.services.length,20);
  assert.deepEqual(state.appointments,before);
  state.services.find(s=>s.id==="remiendos")!.baseCOP=12000;
  assert.equal(upgradedCatalog(state),null);
  assert.deepEqual(decodeTables(encodeTables(state)).appointments,state.appointments);
});
