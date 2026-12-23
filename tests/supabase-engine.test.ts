import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";
import { PGlite } from "@electric-sql/pglite";
import { Engine } from "../src/server/engine";
import type { Provider } from "../src/server/provider";
import { createSupabaseProvider } from "../src/server/supabase-provider";
import { SupabaseStore, SUPABASE_PROJECT_URL, RECEIPT_BUCKET } from "../src/server/supabase";
import { backupSupabase } from "../src/server/supabase-backup";
import { recordTotals } from "../src/lib/finance";
import { ZONE } from "../src/lib/model";

async function fixture(t: { after: (fn: () => Promise<void>) => void }) {
  const prefix = path.join(os.tmpdir(), "valnnails-supabase-engine-");
  const root = await fs.mkdtemp(prefix), db = new PGlite();
  t.after(async () => { await db.close(); assert(path.resolve(root).startsWith(path.resolve(prefix))); await fs.rm(root, { recursive: true, force: true }); });
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`);
  await db.exec(await fs.readFile("supabase/migrations/20261221211613_valnnails_storage.sql", "utf8"));
  await db.exec(await fs.readFile("supabase/migrations/20261222000731_employee_calendar_color.sql", "utf8"));
  await db.exec(await fs.readFile("supabase/migrations/20261223005228_service_quantity.sql", "utf8"));
  await db.exec(await fs.readFile("supabase/migrations/20261223065134_booking_email.sql", "utf8"));
  const files = new Map<string, { mime: string; bytes: Buffer }>(), events = new Set<string>();
  let failures = 0;
  const store = new SupabaseStore(async () => ({ url: SUPABASE_PROJECT_URL, secret: "sb_secret_synthetic_local_integration_12345" }), async (url, options) => {
    const pathname = new URL(String(url)).pathname;
    if (pathname.startsWith("/rest/v1/rpc/")) {
      const name = pathname.split("/").at(-1)!;
      if (name === "valn_commit" && failures > 0) { failures--; return Response.json({ code: "unavailable" }, { status: 503 }); }
      const body = JSON.parse(String(options?.body || "{}"));
      assert(["valn_commit", "valn_read_state", "valn_health"].includes(name));
      try {
        const { rows } = name === "valn_commit"
          ? await db.query<{ value: unknown }>("select public.valn_commit($1::jsonb,$2::text) as value", [JSON.stringify(body.p_state), body.p_commit_id])
          : await db.query<{ value: unknown }>("select public." + name + "() as value");
        return Response.json(rows[0].value);
      } catch (error) { return Response.json({ code: (error as { code: string }).code }, { status: 400 }); }
    }
    if (pathname.startsWith("/storage/v1/bucket/")) return Response.json({ id: RECEIPT_BUCKET, public: false, file_size_limit: 5242880, allowed_mime_types: ["image/jpeg", "image/png", "image/webp"] });
    const id = pathname.split("/").at(-1)!;
    if (options?.method === "POST") {
      files.set(id, { mime: new Headers(options.headers).get("Content-Type")!, bytes: Buffer.from(options.body as Uint8Array) });
      return Response.json({});
    }
    const file = files.get(id);
    return file ? new Response(new Uint8Array(file.bytes), { headers: { "content-type": file.mime } }) : Response.json({}, { status: 404 });
  });
  const fail = async (): Promise<never> => { throw new Error("Legacy storage called"); };
  const calendar: Provider = { ready: fail, read: fail, write: fail, receiptId: fail, upload: fail, download: fail,
    upsert: async a => { events.add(a.googleEventId); }, cancel: async id => { events.delete(id); },
    changes: async () => ({ events: [], full: false, busy: [] }), cursor: async () => {}, watch: async () => {} };
  const provider = createSupabaseProvider(calendar, store, async () => true);
  const journal = path.join(root, "journal.json");
  const app = await new Engine(provider, journal).initialize();
  const state = (await app.view()).state;
  await app.command(state.revision, { type: "settings", settings: { ...state.settings, enabled: true, capacity: 1, weekly: state.settings.weekly.map(d => ({ day: d.day, intervals: [{ start: "09:00", end: "18:00" }] })) } }, "test@invalid.example");
  const input = () => ({ key: randomUUID(), name: "Clienta inventada", phone: "+9991234567", email: "clienta@example.test", services: ["semi-manos"], start: DateTime.now().setZone(ZONE).plus({ days: 2 }).startOf("day").set({ hour: 10 }).toISO()!, depositCOP: 5000 });
  return { db, store, app, provider, journal, files, events, input, failCommits: () => { failures = 3; } };
}

test("Supabase + Engine: reserva, comprobante privado, cobro y respaldo conservan relaciones", async t => {
  const f = await fixture(t);
  const png = Buffer.from([137,80,78,71,13,10,26,10]);
  const input = f.input();
  const appointment = await f.app.book(input, { bytes: png, mime: "image/png" });
  await f.app.book(input, { bytes: png, mime: "image/png" });
  assert.equal(f.events.size, 1); assert.equal(f.files.size, 1);
  let state = await f.store.read();
  assert.equal(state.appointments.length, 1); assert.equal(state.payments.length, 1);
  assert.equal(state.appointments[0].email, input.email);
  assert.deepEqual((await f.app.download(state.payments[0].receiptId!)).bytes, png);
  const checkoutTime = DateTime.fromISO(appointment.start).toMillis();
  t.mock.method(Date, "now", () => checkoutTime);
  state = await f.app.command(state.revision, { type: "record", record: { appointmentId: appointment.id, name: input.name, phone: input.phone, date: appointment.start.slice(0, 10), collectedCOP: 0, lines: [{ serviceId: "semi-manos", extraCOP: 25000, employeeId: null }], reason: "Prueba inventada" } }, "test@invalid.example");
  assert.equal(recordTotals(state, state.records[0]).balance, 75000);
  state = await f.app.command(state.revision, { type: "payment", id: state.payments[0].id, status: "verified" }, "test@invalid.example");
  const saved = await f.store.read();
  assert.equal(saved.records[0].lines[0].baseCOP, 50000);
  assert.equal(saved.records[0].lines[0].extraCOP, 25000);
  assert.equal(recordTotals(saved, saved.records[0]).balance, 70000);
  const collect = { type: "collect" as const, key: randomUUID(), recordId: saved.records[0].id, amountCOP: 20000 };
  state = await f.app.command(saved.revision, collect, "test@invalid.example");
  const replay = await new Engine(f.provider, f.journal).initialize();
  await replay.command(saved.revision, collect, "test@invalid.example");
  const collected = await f.store.read();
  assert.equal(collected.records[0].collectedCOP, 20000);
  assert.equal(recordTotals(collected, collected.records[0]).balance, 50000);
  assert.equal(collected.audit.filter(a => a.entityId === collect.key).length, 1);
  const archive = new Map<string, unknown>();
  const backup = await backupSupabase(f.store, async (name, value) => { archive.set(name, value); });
  assert.equal(backup.receipts, 1); assert(archive.has("manifest.json"));
  assert(archive.has("receipts/" + state.payments[0].receiptId + ".json"));
  assert.equal((await f.app.view()).connected, true);
});

test("Supabase + Engine: un fallo tras Calendar/Storage se recupera sin duplicados", async t => {
  const f = await fixture(t); f.failCommits();
  const input = f.input();
  await assert.rejects(f.app.book(input, { bytes: Buffer.from([137,80,78,71,13,10,26,10]), mime: "image/png" }), /operación/);
  assert.equal(f.events.size, 1); assert.equal(f.files.size, 1); assert.equal((await f.store.read()).appointments.length, 0);
  const recovered = await new Engine(f.provider, f.journal).initialize();
  assert.equal((await recovered.view()).pending, false);
  assert.equal((await f.store.read()).appointments.length, 1);
  assert.equal((await f.store.read()).appointments[0].email, input.email);
  assert.equal(f.events.size, 1); assert.equal(f.files.size, 1);
  await recovered.book(input);
  assert.equal((await f.store.read()).appointments.length, 1);
});

test("un respaldo incompleto de comprobantes no publica un manifiesto válido", async () => {
  const { initialState } = await import("../src/lib/catalog");
  const state = initialState(); state.payments.push({ id: randomUUID(), appointmentId: randomUUID(), recordId: null, amountCOP: 5000, receiptId: randomUUID(), status: "pending", createdAt: "2026-12-21T00:00:00Z", updatedAt: "2026-12-21T00:00:00Z" });
  const saved: string[] = [];
  await assert.rejects(backupSupabase({ read: async () => state, download: async () => { throw new Error("test download failure"); } }, async name => { saved.push(name); }));
  assert(!saved.includes("manifest.json"));
});


test("respaldo incluye fotos del catálogo y no publica manifiesto si falta una",async()=>{
  const {initialState}=await import("../src/lib/catalog");const state=initialState();
  const imageId=randomUUID();state.categories!.push({id:randomUUID(),name:"Catálogo QA",selection:"single",imageId});
  const saved=new Map<string,unknown>();
  await backupSupabase({read:async()=>state,download:async id=>{assert.equal(id,imageId);return {mime:"image/png",bytes:Buffer.from("QA")};}},async(name,value)=>{saved.set(name,value);});
  assert(saved.has("catalog-images/"+imageId+".json"));assert(saved.has("manifest.json"));
  const partial:string[]=[];
  await assert.rejects(backupSupabase({read:async()=>state,download:async()=>{throw new Error("QA image unavailable");}},async name=>{partial.push(name);}));
  assert(!partial.includes("manifest.json"));
});
