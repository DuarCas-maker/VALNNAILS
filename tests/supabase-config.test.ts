import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createDecipheriv, createHash } from "node:crypto";
import { SUPABASE_URL, validateSupabaseInput, writeSupabaseConfig } from "../scripts/supabase-config.mjs";

const values = { url: SUPABASE_URL, secret: "sb_secret_synthetic_test_only_12345678" };
const encryption = "synthetic-encryption-key-for-tests-only-123456";
const accept = async () => new Response("[]", { status: 200 });
async function workspace(t: { after: (fn: () => Promise<void>) => void }) {
  const prefix = path.join(os.tmpdir(), "valnnails-supabase-config-");
  const root = await fs.mkdtemp(prefix);
  t.after(async () => {
    assert(path.resolve(root).startsWith(path.resolve(prefix)));
    await fs.rm(root, { recursive: true, force: true });
  });
  return root;
}
test("Supabase local admite solo secret key y proyecto esperado, sin inyección", () => {
  assert.deepEqual(validateSupabaseInput(values), values);
  for (const bad of [{ ...values, url: "https://other.invalid" }, { ...values, secret: "sb_publishable_test" }, { ...values, secret: values.secret + "\n" }, { ...values, path: "elsewhere" }])
    assert.throws(() => validateSupabaseInput(bad), /INVALID_SUPABASE/);
});
test("la clave se valida contra el destino fijo y se conserva cifrada sin cambiar Google", async t => {
  const root = await workspace(t);
  await fs.writeFile(path.join(root, ".env.local"), "synthetic-google-config-preserved");
  const result = await writeSupabaseConfig(values, root, encryption, async (url, options) => {
    assert.equal(url, SUPABASE_URL + "/storage/v1/bucket");
    const headers = new Headers(options?.headers);
    assert.equal(headers.get("apikey"), values.secret);
    assert.equal(headers.get("Authorization"), null);
    assert.equal(options?.redirect, "error");
    return accept();
  });
  assert.deepEqual(result, { ok: true, code: "SAVED" });
  const bytes = await fs.readFile(path.join(root, ".data/google-supabase/supabase-connection.json"), "utf8");
  assert(!bytes.includes(values.secret));
  const envelope = JSON.parse(bytes);
  const decipher = createDecipheriv("aes-256-gcm", createHash("sha256").update(encryption).digest(), Buffer.from(envelope.iv, "base64"));
  decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));
  const decoded = JSON.parse(Buffer.concat([decipher.update(Buffer.from(envelope.data, "base64")), decipher.final()]).toString());
  assert.deepEqual(decoded, values);
  assert.equal(await fs.readFile(path.join(root, ".env.local"), "utf8"), "synthetic-google-config-preserved");
  await assert.rejects(writeSupabaseConfig(values, root, encryption, accept), /CONFIG_EXISTS/);
});
test("una clave rechazada o un fallo de red no crean configuración ni exponen la entrada", async t => {
  const root = await workspace(t);
  await assert.rejects(writeSupabaseConfig(values, root, encryption, async () => new Response("denied", { status: 401 })), /KEY_REJECTED/);
  await assert.rejects(writeSupabaseConfig(values, root, encryption, async () => { throw new Error(values.secret); }), error => error instanceof Error && error.message === "CONNECTION_FAILED");
  await assert.rejects(fs.access(path.join(root, ".data/google-supabase/supabase-connection.json")));
});
