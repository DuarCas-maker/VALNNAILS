import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { AppError } from "@/lib/model";
import { runtime, sessionKey } from "./config";
const ISSUER = "agenda-servicios";
export const SESSION_COOKIE = "agenda_session";
export const OAUTH_COOKIE = "agenda_oauth";
export async function signToken(
  payload: Record<string, unknown>,
  audience: string,
  expires = "8h",
) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(sessionKey());
}
export async function readToken(token: string, audience: string) {
  const result = await jwtVerify(token, sessionKey(), {
    algorithms: ["HS256"],
    issuer: ISSUER,
    audience,
  });
  return result.payload;
}
export async function adminSession() {
  try {
    const passwordToken = (await cookies()).get("agenda_password")?.value;
    if (passwordToken) {
      const { passwordAuth } = await import("./password-auth");
      return await passwordAuth.verify(passwordToken, runtime().adminEmail);
    }
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const payload = await readToken(token, "admin"),
      c = runtime();
    if (typeof payload.email !== "string") return null;
    if (c.demo && payload.email === "demo@local.invalid")
      return { email: payload.email };
    if (!c.adminEmail || payload.email.toLowerCase() !== c.adminEmail)
      return null;
    return { email: payload.email };
  } catch {
    return null;
  }
}
export async function requireAdmin() {
  const session = await adminSession();
  if (!session)
    throw new AppError(
      "UNAUTHORIZED",
      "Inicia sesión con la cuenta administradora.",
      401,
    );
  return session;
}
export function checkOrigin(request: Request) {
  if (request.headers.get("origin") !== runtime().appUrl)
    throw new AppError("ORIGIN", "Solicitud no permitida.", 403);
}
const limits = new Map<string, { count: number; expires: number }>();
let reservationUploads = 0;
export function acquireReservationUpload() {
  if (reservationUploads >= 6)
    throw new AppError("BUSY", "Hay varias reservas en proceso. Intenta nuevamente en un momento.", 429);
  reservationUploads++;
  let released = false;
  return () => {
    if (!released) { released = true; reservationUploads--; }
  };
}
export function rateLimit(key: string, max = 60, windowMs = 60_000) {
  const now = Date.now();
  if (limits.size > 10000) {
    for (const [k, v] of limits) if (v.expires < now) limits.delete(k);
    if (limits.size > 10000)
      throw new AppError(
        "RATE_LIMIT",
        "Hay muchas solicitudes. Intenta de nuevo en un minuto.",
        429,
      );
  }
  const value = limits.get(key);
  if (!value || value.expires < now) {
    limits.set(key, { count: 1, expires: now + windowMs });
    return;
  }
  if (++value.count > max)
    throw new AppError(
      "RATE_LIMIT",
      "Espera un momento antes de volver a intentarlo.",
      429,
    );
}
export function requestKey(request: Request, prefix: string) {
  return prefix + ":" + (request.headers.get("x-real-ip") || "local");
}
export const cookieOptions = () => ({
  httpOnly: true,
  secure: runtime().appUrl.startsWith("https:"),
  sameSite: "lax" as const,
  path: "/",
  maxAge: 8 * 3600,
});
export async function validateImage(file: File) {
  if (file.size < 1 || file.size > 5 * 1024 * 1024)
    throw new AppError("FILE_SIZE", "El comprobante debe pesar hasta 5 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  let mime = "";
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])))
    mime = "image/jpeg";
  if (
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    mime = "image/png";
  if (
    bytes.subarray(0, 4).toString() === "RIFF" &&
    bytes.subarray(8, 12).toString() === "WEBP"
  )
    mime = "image/webp";
  if (!mime || file.type !== mime)
    throw new AppError(
      "FILE_TYPE",
      "Adjunta una imagen JPG, PNG o WebP válida.",
    );
  return { bytes, mime };
}
export async function limitedForm(request: Request) {
  const max = 6 * 1024 * 1024;
  if (Number(request.headers.get("content-length") || 0) > max)
    throw new AppError("BODY_SIZE", "El archivo es demasiado grande.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new AppError("BODY", "Faltan los datos de la reserva.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new AppError("BODY_SIZE", "El archivo es demasiado grande.", 413);
    }
    chunks.push(value);
  }
  return new Response(Buffer.concat(chunks), {
    headers: { "content-type": request.headers.get("content-type") || "" },
  }).formData();
}
