import path from "node:path";
import { AppError } from "@/lib/model";
import type { StorageProvider } from "@/lib/google-scopes";
export function runtime() {
  const mode = process.env.APP_MODE === "demo" ? "demo" : "google";
  const storage = process.env.STORAGE_PROVIDER || "google-sheets";
  if (storage !== "google-sheets" && storage !== "supabase")
    throw new AppError("CONFIGURATION", "Revisa el proveedor de almacenamiento.", 503);
  const appUrl = process.env.APP_URL || "http://localhost:3000",
    url = new URL(appUrl);
  if (
    mode === "demo" &&
    (process.env.NODE_ENV === "production" ||
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
  )
    throw new AppError(
      "DEMO_DISABLED",
      "La demostración solo está disponible en desarrollo local.",
      503,
    );
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:")
    throw new AppError(
      "HTTPS_REQUIRED",
      "Configura un dominio HTTPS antes de activar la aplicación.",
      503,
    );
  return {
    mode,
    demo: mode === "demo",
    emailEnabled: process.env.EMAIL_ENABLED === "true",
    storageProvider: storage as StorageProvider,
    appUrl: url.origin,
    dataDir: path.resolve(process.env.DATA_DIR || ".data"),
    adminEmail: (process.env.ADMIN_EMAIL || "").trim().toLowerCase(),
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    sessionSecret: process.env.SESSION_SECRET || "",
    encryptionKey: process.env.TOKEN_ENCRYPTION_KEY || "",
  };
}
export function googleConfigured() {
  const c = runtime();
  return !!(
    c.adminEmail &&
    c.clientId &&
    c.clientSecret &&
    c.sessionSecret.length >= 32 &&
    c.encryptionKey.length >= 32
  );
}
export function sessionKey() {
  const key = runtime().sessionSecret;
  if (key.length < 32)
    throw new AppError(
      "CONFIGURATION",
      "Falta configurar una clave de sesión segura.",
      503,
    );
  return new TextEncoder().encode(key);
}
