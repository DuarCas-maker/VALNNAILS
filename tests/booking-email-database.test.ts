import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { initialState } from "../src/lib/catalog";
import { snapshot } from "../src/lib/domain";
import { encodeDatabase, decodeDatabase, type DatabaseState } from "../src/server/supabase-codec";

const filename = "20261223065134_booking_email.sql";
test("correo DB: expansión con históricos, RPC, clientes anteriores, permisos y reversa protegida", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public to anon,authenticated,service_role; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);");
    for (const name of ["20261221211613_valnnails_storage.sql", "20261222000731_employee_calendar_color.sql", "20261223005228_service_quantity.sql"])
      await db.exec(await fs.readFile("supabase/migrations/" + name, "utf8"));
    const state = initialState(true), at = "2026-12-26T15:00:00.000Z";
    state.appointments.push({ id: randomUUID(), key: randomUUID(), name: "Clienta sintética", phone: "+9991234567",
      start: at, end: "2026-12-26T16:00:00.000Z", status: "confirmed", lines: snapshot([state.services.find(s => s.id === "semi-manos")!]),
      conflicts: [], googleEventId: randomUUID(), createdAt: at, updatedAt: at });
    async function commit(payload: DatabaseState) {
      const value = JSON.stringify(payload);
      await db.query("select public.valn_commit($1::jsonb,$2::text)", [value, createHash("sha256").update(value).digest("hex")]);
    }
    const read = async () => decodeDatabase((await db.query<{ state: unknown }>("select public.valn_read_state() as state")).rows[0].state);
    state.revision = 1;
    await commit(encodeDatabase(state));
    await db.exec(await fs.readFile("supabase/migrations/" + filename, "utf8"));
    assert.deepEqual((await read()).appointments, state.appointments);
    state.appointments[0].email = "clienta@example.test";
    state.revision++;
    await commit(encodeDatabase(state));
    assert.equal((await read()).appointments[0].email, state.appointments[0].email);
    state.revision++;
    const old = encodeDatabase(state);
    delete old.appointments[0].email;
    await commit(old);
    assert.equal((await read()).appointments[0].email, state.appointments[0].email);
    for (const email of ["", "correo", "a b@example.test", " clienta@example.test", "a".repeat(255) + "@example.test"])
      await assert.rejects(db.query("update public.valn_appointments set email=$1", [email]), /check constraint/);
    for (const [role, identity] of [["anon", null], ["authenticated", randomUUID()], ["authenticated", randomUUID()]] as const) {
      await assert.rejects(db.transaction(async tx => {
        await tx.exec("set local role " + role);
        await tx.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({ sub: identity, role })]);
        await tx.query("select email from public.valn_appointments");
      }), /permission denied/);
      await assert.rejects(db.transaction(async tx => {
        await tx.exec("set local role " + role);
        await tx.query("select public.valn_read_state()");
      }), /permission denied/);
    }
    await db.transaction(async tx => {
      await tx.exec("set local role service_role");
      assert.equal((await tx.query<{ email: string }>("select email from public.valn_appointments")).rows[0].email, state.appointments[0].email);
    });
    const rollback = await fs.readFile("supabase/rollback/" + filename, "utf8");
    await assert.rejects(db.exec(rollback), /Email data exists/);
    assert.equal((await read()).appointments[0].email, state.appointments[0].email);
    await db.query("update public.valn_appointments set email=null");
    await db.exec(rollback);
    assert.equal((await db.query("select 1 from information_schema.columns where table_name='valn_appointments' and column_name='email'")).rows.length, 0);
    await db.exec(await fs.readFile("supabase/migrations/" + filename, "utf8"));
    assert.equal((await read()).appointments[0].email, undefined);
  } finally { await db.close(); }
});
