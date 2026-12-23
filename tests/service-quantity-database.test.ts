import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { initialState } from "../src/lib/catalog";
import { encodeDatabase, decodeDatabase } from "../src/server/supabase-codec";
import { prepareAppointment } from "../src/lib/admin-appointment";
import { DateTime } from "luxon";

const file = "20261223000000_service_quantity.sql";
async function setup() {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon,authenticated,service_role; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);");
  for (const name of ["20261221211613_valnnails_storage.sql", "20261222000731_employee_calendar_color.sql"])
    await db.exec(await fs.readFile("supabase/migrations/"+name,"utf8"));
  return db;
}
test("quantity: expansión conserva históricos, cliente anterior, RLS y reversa segura", async () => {
  const db = await setup();
  try {
    const state = initialState(true);
    const item = prepareAppointment(state,{type:"appointment",key:randomUUID(),name:"Cliente sintética",phone:"+9991234567",start:"2026-12-24T10:00:00-05:00",lines:[{serviceId:"remiendos",employeeId:null,quantity:3}],reason:"Prueba"},randomUUID(),DateTime.fromISO("2026-12-22T08:00:00-05:00"));
    // First persist a historical line through the old RPC, which knows no quantity.
    const historical = {...item,lines:item.lines.map(l=>({...l,serviceId:"polygel-bano",category:"Polygel" as const,name:"Histórico",baseCOP:9000,durationMin:10,quantity:undefined}))};
    state.services=state.services.filter(s=>s.category!=="Remiendos" && !s.id.includes("mantenimiento-"));
    state.appointments.push(historical);
    state.revision=1;
    async function commit(payload: unknown) { const value=JSON.stringify(payload); await db.query("select public.valn_commit($1::jsonb,$2::text)",[value,createHash("sha256").update(value).digest("hex")]); }
    await commit(encodeDatabase(state));
    await db.exec(await fs.readFile("supabase/migrations/"+file,"utf8"));
    const read = async () => decodeDatabase((await db.query<{state:unknown}>("select public.valn_read_state() as state")).rows[0].state);
    assert.equal((await read()).appointments[0].lines[0].baseCOP,9000);
    assert.equal((await read()).appointments[0].lines[0].quantity,undefined);
    state.services=initialState(true).services;
    state.appointments.push({...item,id:randomUUID(),key:randomUUID(),googleEventId:randomUUID(),lines:item.lines.map(l=>({...l,id:randomUUID()}))});
    state.records.push({id:randomUUID(),appointmentId:item.id,name:item.name,phone:item.phone,date:"2026-12-24",lines:item.lines.map(l=>({...l,id:randomUUID(),extraCOP:5000})),collectedCOP:0,status:"active",createdAt:item.createdAt,updatedAt:item.updatedAt});
    state.revision++;
    await commit(encodeDatabase(state));
    assert.equal((await read()).appointments[1].lines[0].quantity,3);
    assert.equal((await read()).records[0].lines[0].quantity,3);
    state.revision++;
    const old = encodeDatabase(state);
    for(const line of [...old.appointment_lines,...old.record_lines]) delete line.quantity;
    await commit(old);
    assert.equal((await read()).records[0].lines[0].quantity,3);
    await assert.rejects(db.query("update public.valn_record_lines set quantity=21"),/check constraint/);
    await assert.rejects(db.query("update public.valn_record_lines set category='Polygel' where quantity=3"),/check constraint/);
    for (const role of ["anon","authenticated"])
      await assert.rejects(db.transaction(async tx=>{await tx.exec("set local role "+role);await tx.query("select quantity from public.valn_record_lines");}),/permission denied/);
    await assert.rejects(db.exec(await fs.readFile("supabase/rollback/"+file,"utf8")),/Quantity data exists/);
    assert.equal((await read()).appointments[1].lines[0].quantity,3);
  } finally { await db.close(); }
  const empty = await setup();
  try {
    await empty.exec(await fs.readFile("supabase/migrations/"+file,"utf8"));
    await empty.exec(await fs.readFile("supabase/rollback/"+file,"utf8"));
    assert.equal((await empty.query("select 1 from information_schema.columns where table_name='valn_record_lines' and column_name='quantity'")).rows.length,0);
    await empty.exec(await fs.readFile("supabase/migrations/"+file,"utf8"));
  } finally {await empty.close();}
});
