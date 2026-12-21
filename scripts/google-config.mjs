import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
export const LOCAL_ORIGIN = "http://localhost:3000";
export const CALLBACK = LOCAL_ORIGIN + "/api/auth/callback";
export class SetupError extends Error {
  constructor(code) { super(code); this.code = code; }
}

export function validateGoogleInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new SetupError("INVALID_INPUT");
  if (Object.keys(input).some(key => !["email", "clientId", "clientSecret"].includes(key)))
    throw new SetupError("INVALID_INPUT");
  for (const key of ["email", "clientId", "clientSecret"]) {
    if (typeof input[key] !== "string" || /[\r\n\0]/.test(input[key])) throw new SetupError("INVALID_INPUT");
  }
  const email = input.email.trim().toLowerCase();
  const clientId = input.clientId.trim();
  const clientSecret = input.clientSecret.trim();
  if (email.length > 254 || !/^[A-Za-z0-9.!%+_\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(email))
    throw new SetupError("INVALID_EMAIL");
  if (clientId.length > 256 || !/^[A-Za-z0-9._-]+\.apps\.googleusercontent\.com$/.test(clientId))
    throw new SetupError("INVALID_CLIENT");
  if (!/^[A-Za-z0-9_-]{8,512}$/.test(clientSecret)) throw new SetupError("INVALID_SECRET");
  return { email, clientId, clientSecret };
}

export function parseOAuthJson(value) {
  let data;
  try { data = JSON.parse(value); } catch { throw new SetupError("INVALID_JSON"); }
  if (!data?.web || data.installed) throw new SetupError("WEB_CLIENT_REQUIRED");
  if (!Array.isArray(data.web.redirect_uris) || !data.web.redirect_uris.includes(CALLBACK))
    throw new SetupError("CALLBACK_MISSING");
  return { clientId: data.web.client_id, clientSecret: data.web.client_secret };
}

export async function privateAcl(file, directory = false) {
  if (process.platform !== "win32") return fs.chmod(file, directory ? 0o700 : 0o600);
  const { stdout } = await run("whoami.exe", ["/user", "/fo", "csv", "/nh"], { windowsHide: true });
  const sid = stdout.match(/S-1-\d+(?:-\d+)+/)?.[0];
  if (!sid) throw new SetupError("PRIVATE_PERMISSIONS");
  const permissions = directory ? "(OI)(CI)F" : "F";
  try {
    await run("icacls.exe", [file, "/inheritance:r", "/grant:r", "*" + sid + ":" + permissions,
      "*S-1-5-18:" + permissions], { windowsHide: true });
  } catch { throw new SetupError("PRIVATE_PERMISSIONS"); }
}

export async function writeGoogleConfig(input, root) {
  const values = validateGoogleInput(input);
  const target = path.join(root, ".env.local");
  try { await fs.lstat(target); throw new SetupError("CONFIG_EXISTS"); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  const directory = path.join(root, ".data", "google-supabase");
  await fs.mkdir(directory, { recursive: true, mode: 0o700 });
  await privateAcl(directory, true);
  const temporary = path.join(directory, "configuration-" + randomUUID() + ".tmp");
  const handle = await fs.open(temporary, "wx", 0o600);
  try {
    await privateAcl(temporary);
    const entries = {
      APP_MODE: "google", STORAGE_PROVIDER: "supabase", APP_URL: LOCAL_ORIGIN,
      ADMIN_EMAIL: values.email, GOOGLE_CLIENT_ID: values.clientId, GOOGLE_CLIENT_SECRET: values.clientSecret,
      SESSION_SECRET: randomBytes(48).toString("base64url"),
      TOKEN_ENCRYPTION_KEY: randomBytes(48).toString("base64url"),
      DATA_DIR: "./.data/google-supabase", START_BACKGROUND_JOBS: "false",
    };
    await handle.writeFile(Object.entries(entries).map(([key, value]) => key + "=" + JSON.stringify(value)).join("\n") + "\n");
    await handle.sync();
    await handle.close();
    // Atomic publication with exclusive destination; never overwrite an existing key file.
    try { await fs.link(temporary, target); }
    catch (error) { if (error.code === "EEXIST") throw new SetupError("CONFIG_EXISTS"); throw error; }
    return { ok: true, code: "SAVED" };
  } finally {
    await handle.close().catch(() => {});
    await fs.unlink(temporary).catch(() => {});
  }
}

async function main() {
  let text = "";
  try {
    for await (const chunk of process.stdin) {
      text += chunk.toString("utf8");
      if (Buffer.byteLength(text) > 8192) throw new SetupError("INVALID_INPUT");
    }
    const input = JSON.parse(text);
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const result = await writeGoogleConfig(input, root);
    process.stdout.write(JSON.stringify(result));
  } catch (error) {
    const code = error instanceof SetupError ? error.code : "SAVE_FAILED";
    process.stdout.write(JSON.stringify({ ok: false, code }));
    process.exitCode = 1;
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void main();
