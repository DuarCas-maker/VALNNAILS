import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { CALLBACK, parseOAuthJson, validateGoogleInput, writeGoogleConfig } from "../scripts/google-config.mjs";

const input = { email: "OWNER@EXAMPLE.INVALID", clientId: "123-test.apps.googleusercontent.com", clientSecret: "synthetic-GOCSPX-test-only" };
const run = promisify(execFile);
async function workspace(t: { after: (fn: () => Promise<void>) => void }) {
  const prefix = path.join(os.tmpdir(), "valnnails-config-test-");
  const root = await fs.mkdtemp(prefix);
  t.after(async () => {
    assert(path.resolve(root).startsWith(path.resolve(prefix)) && path.resolve(root) !== path.resolve(os.tmpdir()));
    await fs.rm(root, { recursive: true, force: true });
  });
  return root;
}

test("OAuth local acepta solo JSON Web con callback exacto", () => {
  const data = { web: { client_id: input.clientId, client_secret: input.clientSecret, redirect_uris: [CALLBACK] } };
  assert.equal(parseOAuthJson(JSON.stringify(data)).clientId, input.clientId);
  assert.throws(() => parseOAuthJson(JSON.stringify({ installed: data.web })), /WEB_CLIENT_REQUIRED/);
  assert.throws(() => parseOAuthJson(JSON.stringify({ web: { ...data.web, redirect_uris: ["https://other.invalid/callback"] } })), /CALLBACK_MISSING/);
});

test("configurador rechaza campos ajenos, saltos de linea y secretos vacios sin exponerlos", () => {
  assert.equal(validateGoogleInput(input).email, "owner@example.invalid");
  for (const bad of [
    { ...input, clientSecret: "" }, { ...input, clientSecret: "private\nAPP_MODE=demo" },
    { ...input, email: "invalid" }, { ...input, root: "/elsewhere" },
  ]) {
    assert.throws(() => validateGoogleInput(bad), error => error instanceof Error && !error.message.includes("private"));
  }
});

test("configurador escribe archivo privado, claves independientes y respuesta sin credenciales", async (t) => {
  const root = await workspace(t);
  const result = await writeGoogleConfig(input, root);
  assert.deepEqual(result, { ok: true, code: "SAVED" });
  const config = await fs.readFile(path.join(root, ".env.local"), "utf8"); // Synthetic fixture only.
  assert(config.includes('STORAGE_PROVIDER="supabase"'));
  assert(config.includes(input.clientSecret));
  const session = config.match(/SESSION_SECRET="([^"]+)"/)![1];
  const encryption = config.match(/TOKEN_ENCRYPTION_KEY="([^"]+)"/)![1];
  assert(session.length >= 32 && encryption.length >= 32 && session !== encryption);
  assert(!JSON.stringify(result).includes(input.clientSecret));
  if (process.platform === "win32") {
    const { stdout } = await run("icacls.exe", [path.join(root, ".env.local")], { windowsHide: true });
    assert(!stdout.includes("(I)"), "El archivo no hereda permisos del workspace.");
  } else {
    assert.equal((await fs.stat(path.join(root, ".env.local"))).mode & 0o777, 0o600);
  }
});

test("configuracion existente y guardados simultaneos no se sobrescriben", async (t) => {
  const root = await workspace(t);
  const results = await Promise.allSettled([writeGoogleConfig(input, root), writeGoogleConfig(input, root)]);
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  const before = await fs.readFile(path.join(root, ".env.local"), "utf8");
  await assert.rejects(writeGoogleConfig({ ...input, clientSecret: "different-synthetic-secret" }, root), /CONFIG_EXISTS/);
  assert.equal(await fs.readFile(path.join(root, ".env.local"), "utf8"), before);
});
