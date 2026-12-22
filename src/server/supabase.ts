import { createHash } from "node:crypto";
import { AppError, type DataState, type Receipt } from "@/lib/model";
import { runtime } from "./config";
import { readPrivate } from "./local-files";
import { validateImage } from "./security";
import { decodeDatabase, encodeDatabase } from "./supabase-codec";
import type { Database } from "@/lib/database.types";

export const SUPABASE_PROJECT_URL = "https://zzeausxoxkmppfsejooa.supabase.co";
export const RECEIPT_BUCKET = "valnnails-receipts";
const MAX_RECEIPT = 5 * 1024 * 1024;
const mimeTypes = ["image/jpeg", "image/png", "image/webp"];
export interface SupabaseConnection { url: string; secret: string }
export async function supabaseConnection(): Promise<SupabaseConnection | null> {
  const env = process.env.SUPABASE_URL || process.env.SUPABASE_SECRET_KEY;
  const value = env ? { url: process.env.SUPABASE_URL, secret: process.env.SUPABASE_SECRET_KEY }
    : await readPrivate<SupabaseConnection>("supabase-connection.json");
  if (!value) return null;
  if (value.url !== SUPABASE_PROJECT_URL || !/^sb_secret_[A-Za-z0-9_-]{16,240}$/.test(value.secret || ""))
    throw new AppError("SUPABASE_CONFIG", "Revisa la configuración privada de Supabase.", 503);
  return value as SupabaseConnection;
}

export class SupabaseStore {
  constructor(private connection = supabaseConnection, private transport: typeof fetch = fetch) {}
  async configured() { return !!(await this.connection()); }
  private async request(path: string, options: RequestInit = {}) {
    const connection = await this.connection();
    if (!connection) throw new AppError("SUPABASE_CONFIG", "Falta guardar la clave privada de Supabase.", 503);
    // Every operation below is read-only or idempotent (commit token / fixed object ID).
    for (let attempt = 0; attempt < 3; attempt++) {
      let response: Response;
      try {
        response = await this.transport(connection.url + path, {
          ...options, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(15000),
          headers: { apikey: connection.secret, ...options.headers },
        });
      } catch {
        if (attempt < 2) { await new Promise(resolve => setTimeout(resolve, 200 * 2 ** attempt)); continue; }
        throw new AppError("SUPABASE_UNAVAILABLE", "No se pudo contactar con Supabase. Reintenta la comprobación.", 503);
      }
      if (response.ok) return response;
      const status = response.status;
      let code: unknown;
      try { code = (await response.json()).code; } catch {}
      if ((status === 429 || status >= 500) && code !== "40001" && attempt < 2) {
        await new Promise(resolve => setTimeout(resolve, 200 * 2 ** attempt)); continue;
      }
      if (code === "40001") throw new AppError("STORAGE_CONFLICT", "Los datos cambiaron. Revisa la operación pendiente antes de continuar.", 409);
      if (status === 401 || status === 403) throw new AppError("SUPABASE_ACCESS", "Supabase rechazó el acceso. Revisa la clave privada y los permisos.", 503);
      if (status === 404 || code === "PGRST202" || code === "42P01") throw new AppError("STORAGE_SCHEMA", "Falta preparar el esquema o el almacenamiento de Supabase.", 503);
      if (code === "23514" || code === "23503" || code === "23505") throw new AppError("STORAGE_CONSTRAINT", "Supabase rechazó datos inconsistentes. Revisa el registro pendiente.", 409);
      throw new AppError("SUPABASE_UNAVAILABLE", "No se pudo completar la operación en Supabase.", 503);
    }
    throw new AppError("SUPABASE_UNAVAILABLE", "Supabase no está disponible.", 503);
  }
  private async rpc<T>(name: Extract<keyof Database["public"]["Functions"], `valn_${string}`>, body = {}): Promise<T> {
    const response = await this.request("/rest/v1/rpc/" + name, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    try { return await response.json() as T; }
    catch { throw new AppError("STORAGE_SCHEMA", "Supabase devolvió una respuesta no válida.", 503); }
  }
  async check() {
    const health = await this.rpc<{ schemaVersion: number; revision: number } | null>("valn_health");
    if (!health || health.schemaVersion !== 1 || !Number.isSafeInteger(health.revision))
      throw new AppError("STORAGE_SCHEMA", "El esquema de Supabase no está inicializado.", 503);
    const response = await this.request("/storage/v1/bucket/" + RECEIPT_BUCKET);
    let bucket: { id?: string; public?: boolean; file_size_limit?: number; allowed_mime_types?: string[] };
    try { bucket = await response.json(); }
    catch { throw new AppError("STORAGE_SCHEMA", "No se pudo comprobar el almacenamiento privado.", 503); }
    if (bucket.id !== RECEIPT_BUCKET || bucket.public !== false || Number(bucket.file_size_limit) !== MAX_RECEIPT ||
      bucket.allowed_mime_types?.length !== mimeTypes.length || !mimeTypes.every(mime => bucket.allowed_mime_types?.includes(mime)))
      throw new AppError("STORAGE_PRIVATE", "Revisa que el espacio de comprobantes sea privado y tenga los límites previstos.", 503);
    return { verifiedAt: new Date().toISOString(), revision: health.revision };
  }
  async ready() { try { await this.check(); return true; } catch { return false; } }
  async read(): Promise<DataState> { return decodeDatabase(await this.rpc("valn_read_state")); }
  async write(state: DataState) {
    const payload = encodeDatabase(state);
    await this.rpc("valn_commit", { p_state: payload, p_commit_id: createHash("sha256").update(JSON.stringify(payload)).digest("hex") });
  }
  private receiptPath(id: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
      throw new AppError("NOT_FOUND", "No se encontró el comprobante.", 404);
    return RECEIPT_BUCKET + "/" + id;
  }
  async upload(receipt: Receipt) {
    const object = this.receiptPath(receipt.id);
    await validateImage(new File([new Uint8Array(receipt.bytes)], "receipt", { type: receipt.mime }));
    const response = await this.request("/storage/v1/object/" + object, {
      method: "POST", headers: { "Content-Type": receipt.mime, "x-upsert": "true" }, body: new Uint8Array(receipt.bytes),
    });
    await response.body?.cancel();
  }
  async download(id: string) {
    const response = await this.request("/storage/v1/object/authenticated/" + this.receiptPath(id));
    const mime = response.headers.get("content-type")?.split(";")[0] || "";
    if (!mimeTypes.includes(mime) || Number(response.headers.get("content-length") || 0) > MAX_RECEIPT) {
      await response.body?.cancel();
      throw new AppError("FILE_TYPE", "El comprobante almacenado no es válido.", 503);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.length || bytes.length > MAX_RECEIPT) throw new AppError("FILE_SIZE", "El comprobante almacenado excede el límite permitido.", 503);
    return { mime, bytes };
  }
}
export const supabaseStore = new SupabaseStore();
export async function supabaseStatus() {
  if (runtime().demo || runtime().storageProvider !== "supabase") return {};
  let configured = false;
  try {
    configured = await supabaseStore.configured();
    if (!configured) return { supabaseConfigured: false, supabaseReady: false, supabaseVerifiedAt: null };
    const result = await supabaseStore.check();
    return { supabaseConfigured: true, supabaseReady: true, supabaseVerifiedAt: result.verifiedAt };
  } catch { return { supabaseConfigured: configured, supabaseReady: false, supabaseVerifiedAt: null }; }
}
