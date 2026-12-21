import fs from "node:fs/promises";
import path from "node:path";
import {
  randomUUID,
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { runtime } from "./config";
export async function atomicJson(file: string, value: unknown) {
  await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = file + "." + randomUUID() + ".tmp",
    handle = await fs.open(temporary, "wx", 0o600);
  try {
    await handle.writeFile(JSON.stringify(value));
    await handle.sync();
  } finally {
    await handle.close();
  }
  await fs.rename(temporary, file);
}
export async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}
export function dataPath(name: string) {
  return path.join(runtime().dataDir, name);
}
function key() {
  const value = runtime().encryptionKey;
  if (value.length < 32) throw new Error("TOKEN_KEY_MISSING");
  return createHash("sha256").update(value).digest();
}
export async function savePrivate(name: string, value: unknown) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(), iv),
    bytes = Buffer.concat([
      cipher.update(JSON.stringify(value), "utf8"),
      cipher.final(),
    ]);
  await atomicJson(dataPath(name), {
    version: 1,
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    data: bytes.toString("base64"),
  });
}
export async function readPrivate<T>(name: string): Promise<T | null> {
  const stored = await readJson<{
    version: number;
    iv: string;
    tag: string;
    data: string;
  }>(dataPath(name));
  if (!stored) return null;
  const cipher = createDecipheriv(
    "aes-256-gcm",
    key(),
    Buffer.from(stored.iv, "base64"),
  );
  cipher.setAuthTag(Buffer.from(stored.tag, "base64"));
  return JSON.parse(
    Buffer.concat([
      cipher.update(Buffer.from(stored.data, "base64")),
      cipher.final(),
    ]).toString("utf8"),
  ) as T;
}
