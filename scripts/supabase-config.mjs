import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import { privateAcl, SetupError } from "./google-config.mjs";

export const SUPABASE_URL = "https://zzeausxoxkmppfsejooa.supabase.co";
export function validateSupabaseInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(k => !["url", "secret"].includes(k)) ||
      input.url !== SUPABASE_URL || typeof input.secret !== "string" ||
      !/^sb_secret_[A-Za-z0-9_-]{16,240}$/.test(input.secret))
    throw new SetupError("INVALID_SUPABASE");
  return { url: input.url, secret: input.secret };
}

export async function writeSupabaseConfig(input, root, encryptionKey, transport = fetch) {
  const values = validateSupabaseInput(input);
  if (typeof encryptionKey !== "string" || encryptionKey.length < 32) throw new SetupError("GOOGLE_FIRST");
  const directory = path.join(root, ".data", "google-supabase");
  const target = path.join(directory, "supabase-connection.json");
  try { await fs.lstat(target); throw new SetupError("CONFIG_EXISTS"); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  let response;
  try {
    response = await transport(SUPABASE_URL + "/storage/v1/bucket", {
      headers: { apikey: values.secret }, redirect: "error", signal: AbortSignal.timeout(15000),
    });
  } catch { throw new SetupError("CONNECTION_FAILED"); }
  await response.body?.cancel();
  if (!response.ok) throw new SetupError(response.status === 401 || response.status === 403 ? "KEY_REJECTED" : "CONNECTION_FAILED");
  await fs.mkdir(directory, { recursive: true, mode: 0o700 });
  await privateAcl(directory, true);
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", createHash("sha256").update(encryptionKey).digest(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(values), "utf8"), cipher.final()]);
  const envelope = { version: 1, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: data.toString("base64") };
  const temporary = path.join(directory, "supabase-" + randomUUID() + ".tmp");
  const handle = await fs.open(temporary, "wx", 0o600);
  try {
    await privateAcl(temporary);
    await handle.writeFile(JSON.stringify(envelope)); await handle.sync(); await handle.close();
    try { await fs.link(temporary, target); }
    catch (error) { if (error.code === "EEXIST") throw new SetupError("CONFIG_EXISTS"); throw error; }
    return { ok: true, code: "SAVED" };
  } finally { await handle.close().catch(() => {}); await fs.unlink(temporary).catch(() => {}); }
}

async function main() {
  try {
    let input = "";
    for await (const chunk of process.stdin) {
      input += chunk.toString("utf8");
      if (Buffer.byteLength(input) > 4096) throw new SetupError("INVALID_SUPABASE");
    }
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    // Normal application configuration loading. Values remain inside this process.
    process.loadEnvFile(path.join(root, ".env.local"));
    if (path.resolve(root, process.env.DATA_DIR || ".data") !== path.join(root, ".data", "google-supabase"))
      throw new SetupError("GOOGLE_FIRST");
    process.stdout.write(JSON.stringify(await writeSupabaseConfig(JSON.parse(input), root, process.env.TOKEN_ENCRYPTION_KEY)));
  } catch (error) {
    process.stdout.write(JSON.stringify({ ok: false, code: error instanceof SetupError ? error.code : "SAVE_FAILED" }));
    process.exitCode = 1;
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void main();
