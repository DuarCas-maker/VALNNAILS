import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { initialState } from "../src/lib/catalog";
import { snapshot, selectServices } from "../src/lib/domain";
import { encodeDatabase, decodeDatabase } from "../src/server/supabase-codec";

const file="20261223073148_dynamic_service_catalog.sql";
async function setup(expand=true) {
  const db=new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon,authenticated,service_role; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);");
  for(const name of (await fs.readdir("supabase/migrations")).sort()) {
    if(name===file && !expand) break;
    await db.exec(await fs.readFile("supabase/migrations/"+name,"utf8"));
  }
  return db;
}
async function commit(db:PGlite,payload:ReturnType<typeof encodeDatabase>) {
  const text=JSON.stringify(payload);
  await db.query("select public.valn_commit($1::jsonb,$2::text)",[text,createHash("sha256").update(text).digest("hex")]);
}
async function read(db:PGlite) {return decodeDatabase((await db.query<{state:unknown}>("select public.valn_read_state() as state")).rows[0].state);}
test("catálogo SQL: expansión conserva correo/snapshots y cliente antiguo no elimina metadatos",async()=>{
  const db=await setup(false);
  try {
    const legacy=initialState(true);legacy.revision=1;
    const at="2026-12-25T15:00:00.000Z", line=snapshot(selectServices(legacy,["semi-manos"]))[0];
    legacy.appointments.push({id:randomUUID(),key:randomUUID(),name:"Cliente QA",phone:"+573000000000",email:"qa@example.invalid",start:at,end:"2026-12-25T16:30:00.000Z",status:"confirmed",lines:[line],conflicts:[],googleEventId:"qa",createdAt:at,updatedAt:at});
    await commit(db,encodeDatabase(legacy));
    await db.exec(await fs.readFile("supabase/migrations/"+file,"utf8"));
    assert.deepEqual((await read(db)).appointments,legacy.appointments);
    const state=await read(db);state.revision++;
    const category={id:randomUUID(),name:"Masajes",selection:"multiple" as const,imageId:randomUUID()};state.categories!.push(category);
    const service={id:randomUUID(),category:category.name,name:"Relajante",baseCOP:30000,durationMin:30,active:true,unit:{singular:"sesión",plural:"sesiones",max:5}};state.services.push(service);
    state.appointments[0].lines.push(snapshot(selectServices(state,[service.id],true,{[service.id]:3}))[0]);
    await commit(db,encodeDatabase(state));
    const current=await read(db);
    assert.equal(current.appointments[0].lines[1].unit!.max,5);assert.equal(current.appointments[0].lines[1].quantity,3);
    assert.equal(current.appointments[0].email,"qa@example.invalid");
    current.revision++;const old=encodeDatabase(current);delete old.categories;
    for(const row of [...old.services,...old.appointment_lines,...old.record_lines]) delete row.unit;
    for(const row of [...old.appointment_lines,...old.record_lines]) delete row.quantity;
    await commit(db,old);
    const preserved=await read(db);assert.equal(preserved.categories!.find(c=>c.id===category.id)!.imageId,category.imageId);
    assert.equal(preserved.services.find(s=>s.id===service.id)!.unit!.max,5);
    assert.equal(preserved.appointments[0].lines[1].unit!.name,"Relajante");
    await assert.rejects(db.query("update public.valn_appointment_lines set quantity=6 where service_id=$1",[service.id]),/check constraint/);
    await assert.rejects(db.query("update public.valn_services set unit=$1::jsonb where id=$2",[JSON.stringify({...service.unit,max:21}),service.id]),/check constraint/);
    for(const role of ["anon","authenticated"]) await assert.rejects(db.transaction(async tx=>{await tx.exec("set local role "+role);await tx.query("select * from public.valn_categories");}),/permission denied/);
    await db.transaction(async tx=>{await tx.exec("set local role service_role");assert.equal((await tx.query("select * from public.valn_categories")).rows.length,9);});
    await assert.rejects(db.exec(await fs.readFile("supabase/rollback/"+file,"utf8")),/Catalog data exists/);
    await db.exec("rollback");assert.equal((await read(db)).appointments[0].email,"qa@example.invalid");
  }finally{await db.close();}
});
test("catálogo SQL: reversa sin datos nuevos y reaplicación conservan el esquema previo",async()=>{
  const db=await setup();
  try {
    await db.exec(await fs.readFile("supabase/rollback/"+file,"utf8"));
    assert.equal((await db.query("select 1 from information_schema.tables where table_name='valn_categories'")).rows.length,0);
    assert.equal((await db.query("select 1 from information_schema.columns where table_name='valn_appointments' and column_name='email'")).rows.length,1);
    await db.exec(await fs.readFile("supabase/migrations/"+file,"utf8"));
    assert.equal((await read(db)).categories!.length,8);
  }finally{await db.close();}
});
