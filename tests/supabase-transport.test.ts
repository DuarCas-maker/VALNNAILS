import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { initialState } from "../src/lib/catalog";
import { encodeDatabase } from "../src/server/supabase-codec";
import { RECEIPT_BUCKET, SUPABASE_PROJECT_URL, SupabaseStore } from "../src/server/supabase";
import { createSupabaseProvider } from "../src/server/supabase-provider";
import type { Provider } from "../src/server/provider";

const connection = async () => ({ url: SUPABASE_PROJECT_URL, secret: "sb_secret_synthetic_test_only_123456" });
const bucket = { id: RECEIPT_BUCKET, public: false, file_size_limit: 5242880, allowed_mime_types: ["image/jpeg", "image/png", "image/webp"] };
test("transporte Supabase mantiene clave en apikey, usa RPC y limita Storage a privado", async () => {
  const calls: { path: string; options?: RequestInit }[] = [];
  const store = new SupabaseStore(connection, async (url, options) => {
    const path = String(url).replace(SUPABASE_PROJECT_URL, ""); calls.push({ path, options });
    const headers = new Headers(options?.headers);
    assert.equal(headers.get("apikey"), (await connection()).secret); assert.equal(headers.get("authorization"), null);
    assert.equal(options?.redirect, "error");
    if (path.endsWith("valn_health")) return Response.json({ schemaVersion: 1, revision: 0 });
    if (path.includes("/bucket/")) return Response.json(bucket);
    if (path.endsWith("valn_read_state")) return Response.json(encodeDatabase(initialState()));
    return Response.json(1);
  });
  assert.equal(await store.ready(), true);
  assert.deepEqual(await store.read(), initialState());
  const next = initialState(); next.revision = 1;
  await store.write(next); await store.write(next);
  const writes = calls.filter(c => c.path.endsWith("valn_commit"));
  assert.equal(JSON.parse(String(writes[0].options?.body)).p_commit_id, JSON.parse(String(writes[1].options?.body)).p_commit_id);
  const unsafe = new SupabaseStore(connection, async url => Response.json(String(url).includes("valn_health") ? { schemaVersion: 1, revision: 0 } : { ...bucket, public: true }));
  assert.equal(await unsafe.ready(), false); await assert.rejects(unsafe.check(), /privado/);
});
test("errores no filtran claves/detalles del proveedor y los 4xx no se reintentan", async () => {
  for (const status of [401, 403, 404, 400]) {
    let calls = 0;
    const store = new SupabaseStore(connection, async () => { calls++; return Response.json({ code: status === 400 ? "23514" : "denied", message: "private payload" }, { status }); });
    await assert.rejects(store.read(), error => error instanceof Error && !error.message.includes("private payload") && !error.message.includes("sb_secret_"));
    assert.equal(calls, 1);
  }
  let calls = 0;
  const store = new SupabaseStore(connection, async () => { calls++; if (calls < 3) throw new Error((await connection()).secret); return Response.json(encodeDatabase(initialState())); });
  await store.read(); assert.equal(calls, 3);
});
test("comprobantes conservan ID en reintentos, rechazan rutas ajenas y contenido no permitido", async () => {
  const id = randomUUID(), paths: string[] = [];
  const png = Buffer.from([137,80,78,71,13,10,26,10]);
  const store = new SupabaseStore(connection, async (url, options) => {
    paths.push(String(url));
    if (options?.method === "POST") { assert.equal(new Headers(options.headers).get("x-upsert"), "true"); return Response.json({}); }
    return new Response(png, { headers: { "content-type": "image/png" } });
  });
  await store.upload({ id, mime: "image/png", bytes: png }); await store.upload({ id, mime: "image/png", bytes: png });
  assert.equal(paths[0], paths[1]);
  assert.deepEqual((await store.download(id)).bytes, png);
  await assert.rejects(store.download("../elsewhere"));
  await assert.rejects(store.upload({ id, mime: "image/svg+xml", bytes: Buffer.from("<svg/>") }));
  const unsafe = new SupabaseStore(connection, async () => new Response("<script/>", { headers: { "content-type": "text/html" } }));
  await assert.rejects(unsafe.download(id));
});
test("proveedor nuevo deriva datos/archivos a Supabase y conserva solo efectos Calendar", async () => {
  const fail = async (): Promise<never> => { throw new Error("Legacy storage must not run"); };
  let calendarCalls = 0;
  const calendar: Provider = { ready: fail, read: fail, write: fail, receiptId: fail, upload: fail, download: fail,
    upsert: async () => { calendarCalls++; }, cancel: async () => { calendarCalls++; }, changes: async () => ({ events: [], busy: [], full: false }), cursor: async () => {}, watch: async () => {} };
  const store = new SupabaseStore(connection, async url => {
    if (String(url).includes("valn_health")) return Response.json({ schemaVersion: 1, revision: 0 });
    if (String(url).includes("/bucket/")) return Response.json(bucket);
    return Response.json(encodeDatabase(initialState()));
  });
  const port = createSupabaseProvider(calendar, store, async () => true);
  assert.equal(await port.ready(), true); assert.deepEqual(await port.read(), initialState());
  assert.match(await port.receiptId(), /^[0-9a-f-]{36}$/);
  await port.cancel("synthetic-event"); assert.equal(calendarCalls, 1);
  const missing = new SupabaseStore(async () => null);
  const closed = createSupabaseProvider(calendar, missing, async () => true);
  assert.equal(await closed.ready(), false); await assert.rejects(closed.write(initialState()), /clave privada/);
});
