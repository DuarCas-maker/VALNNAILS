import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { initialState } from "../src/lib/catalog";
import { snapshot } from "../src/lib/domain";
import { encodeDatabase, decodeDatabase } from "../src/server/supabase-codec";
import type { DataState } from "../src/lib/model";

function legacyState() { const state=initialState(); state.services=state.services.filter(s=>s.category!=="Remiendos" && !s.id.includes("mantenimiento-")); state.services.find(s=>s.id==="polygel-bano")!.name="Baño o mantenimiento"; return state; }
const migration = () => fs.readFile("supabase/migrations/20261221211613_valnnails_storage.sql", "utf8");
const bootstrap = `create role anon; create role authenticated; create role service_role bypassrls;
  grant usage on schema public to anon,authenticated,service_role;
  create schema storage;
  create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create function public.rls_auto_enable() returns event_trigger language plpgsql security definer as $$ begin return; end; $$;
  grant execute on function public.rls_auto_enable() to anon,authenticated;`;
async function database() { const db = new PGlite(); await db.exec(bootstrap); await db.exec(await migration()); return db; }
async function read(db: PGlite) {
  const { rows } = await db.query<{ state: unknown }>("select public.valn_read_state() as state");
  return decodeDatabase(rows[0].state);
}
async function commit(db: PGlite, state: DataState, token?: string) {
  const input = JSON.stringify(encodeDatabase(state));
  return db.query("select public.valn_commit($1::jsonb,$2::text)", [input, token || createHash("sha256").update(input).digest("hex")]);
}
function fixture(): DataState {
  const state = legacyState();
  state.revision = 1;
  state.employees.push({ id: randomUUID(), name: "Empleada de prueba", active: true });
  const lines = snapshot([state.services[1], state.services[4]]);
  lines[0].employeeId = state.employees[0].id;
  const id = randomUUID(), at = "2026-12-25T14:00:00.000Z";
  state.appointments.push({ id, key: randomUUID(), name: "Clienta de prueba", phone: "+9991234567", start: at, end: "2026-12-25T18:00:00.000Z", status: "completed", lines, conflicts: [], googleEventId: "synthetic-event-" + id, createdAt: at, updatedAt: at });
  const recordId = randomUUID();
  state.records.push({ id: recordId, appointmentId: id, name: "Clienta de prueba", phone: "+9991234567", date: "2026-12-25", collectedCOP: 80000, status: "active", lines: lines.map((l, i) => ({ ...l, extraCOP: i ? 0 : 50000 })), createdAt: at, updatedAt: at });
  state.payments.push({ id: randomUUID(), appointmentId: id, recordId: null, amountCOP: 50000, receiptId: randomUUID(), status: "verified", createdAt: at, updatedAt: at });
  state.audit.push({ id: randomUUID(), entity: "registro", entityId: recordId, action: "Prueba inventada", before: "null", after: JSON.stringify({ note: "a".repeat(60000) }), actor: "test@invalid.example", at });
  return state;
}

test("Supabase: migración, transacciones, seguridad y reversa en PostgreSQL", async t => {
  const db = await database(); t.after(() => db.close());
  await t.test("desde cero conserva catálogo y agenda cerrada", async () => {
    assert.deepEqual(await read(db), legacyState());
    const { rows } = await db.query<{ count: number }>("select count(*)::int from pg_tables where schemaname='public' and tablename like 'valn_%' and rowsecurity");
    assert.equal(rows[0].count, 10);
    const bucket = await db.query<{ public: boolean; file_size_limit: number }>("select public,file_size_limit from storage.buckets");
    assert.equal(bucket.rows[0].public, false); assert.equal(Number(bucket.rows[0].file_size_limit), 5242880);
  });
  await t.test("anon y dos identidades authenticated no pueden leer ni ejecutar RPC", async () => {
    for (const [role, uid] of [["anon", ""], ["authenticated", randomUUID()], ["authenticated", randomUUID()]]) {
      await assert.rejects(db.transaction(async tx => {
        await tx.exec("set local role " + role);
        await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [uid]);
        await tx.query("select public.valn_read_state()");
      }), /permission denied/);
      await assert.rejects(db.transaction(async tx => { await tx.exec("set local role " + role); await tx.query("select * from public.valn_services"); }), /permission denied/);
    }
    // Even an accidental SELECT grant remains constrained by deny-by-default RLS.
    await db.transaction(async tx => {
      await tx.exec("grant select on public.valn_services to anon; set local role anon");
      assert.equal((await tx.query("select * from public.valn_services")).rows.length, 0);
    });
    await db.exec("revoke select on public.valn_services from anon");
  });
  const state = fixture();
  await t.test("snapshot completo, bases históricas, extras y texto largo tienen roundtrip", async () => {
    await commit(db, state);
    assert.deepEqual(await read(db), state);
    const { rows } = await db.query<{ total_cop: number }>("select total_cop from public.valn_record_lines order by position");
    assert.equal(Number(rows[0].total_cop), 170000);
  });
  await t.test("reintento exacto es idempotente y dos escritores obsoletos no se pisan", async () => {
    await commit(db, state);
    const a = structuredClone(state), b = structuredClone(state); a.revision++; b.revision++;
    a.settings.name = "VALNNAILS A"; b.settings.name = "VALNNAILS B";
    const results = await Promise.allSettled([commit(db, a), commit(db, b)]);
    assert.equal(results.filter(v => v.status === "fulfilled").length, 1);
    const saved = await read(db); assert.equal(saved.revision, 2);
    assert(saved.settings.name === a.settings.name || saved.settings.name === b.settings.name);
  });
  await t.test("FK y extra negativo abortan toda la transacción sin alterar la revisión", async () => {
    const before = await read(db);
    for (const kind of ["extra", "employee"]) {
      const next = structuredClone(before); next.revision++; next.settings.name = "No debe persistir";
      if (kind === "extra") next.records[0].lines[0].extraCOP = -1;
      else next.records[0].lines[0].employeeId = randomUUID();
      await assert.rejects(commit(db, next)); assert.deepEqual(await read(db), before);
    }
  });
  await t.test("no borra entidades históricas ni permite reescribir auditoría", async () => {
    const before = await read(db);
    for (const kind of ["audit-change", "audit-remove", "appointment-remove"]) {
      const next = structuredClone(before); next.revision++;
      if (kind === "audit-change") next.audit[0].after = "alterado";
      if (kind === "audit-remove") next.audit = [];
      if (kind === "appointment-remove") next.appointments = [];
      await assert.rejects(commit(db, next)); assert.deepEqual(await read(db), before);
    }
  });
  await t.test("respaldo y restauración de una copia conservan todos los datos e historial", async () => {
    const before = await read(db);
    const backup = await db.dumpDataDir();
    const restored = new PGlite({ loadDataDir: backup });
    try { assert.deepEqual(await read(restored), before); }
    finally { await restored.close(); }
  });
  await t.test("service_role puede operar, sin funciones definer públicas de la app", async () => {
    await db.transaction(async tx => { await tx.exec("set local role service_role"); assert((await tx.query("select public.valn_health()")).rows.length); });
    const next = await read(db); next.revision++;
    const payload = JSON.stringify(encodeDatabase(next));
    await db.transaction(async tx => {
      await tx.exec("set local role service_role");
      await tx.query("select public.valn_commit($1::jsonb,$2::text)", [payload, createHash("sha256").update(payload).digest("hex")]);
    });
    await assert.rejects(db.transaction(async tx => { await tx.exec("set local role service_role"); await tx.exec("delete from public.valn_appointments"); }), /permission denied/);
    await assert.rejects(db.transaction(async tx => { await tx.exec("set local role service_role"); await tx.exec("update public.valn_audit set action='altered'"); }), /permission denied/);
    const result = await db.query<{ count: number }>("select count(*)::int from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'valn_%' and p.prosecdef");
    assert.equal(result.rows[0].count, 0);
    const acl = await db.query<{ permitted: boolean }>("select has_function_privilege('anon','public.rls_auto_enable()','execute') as permitted");
    assert.equal(acl.rows[0].permitted, false);
  });
  await t.test("reversa desde copia vacía permite volver a aplicar la migración", async () => {
    const copy = await database();
    try {
      await copy.exec(await fs.readFile("supabase/rollback/valnnails_storage.sql", "utf8"));
      assert.equal((await copy.query("select 1 from pg_tables where schemaname='public' and tablename like 'valn_%'")).rows.length, 0);
      await copy.exec(await migration()); assert.deepEqual(await read(copy), legacyState());
    } finally { await copy.close(); }
  });
});
