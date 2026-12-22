import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/model";
import { runtime } from "@/server/config";
import { failure } from "@/server/http";
import { PASSWORD_COOKIE, passwordAuth } from "@/server/password-auth";
import {
  checkOrigin,
  cookieOptions,
  rateLimit,
  requestKey,
  SESSION_COOKIE,
} from "@/server/security";
const inputSchema = z
  .object({
    email: z
      .email()
      .max(254)
      .transform((v) => v.toLowerCase()),
    password: z.string().min(1).max(256),
  })
  .strict();
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    rateLimit(requestKey(request, "password"), 8, 5 * 60_000);
    const reader = request.body?.getReader();
    if (!reader) throw new AppError("BODY", "Faltan los datos de acceso.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 2048) {
        await reader.cancel();
        throw new AppError("BODY_SIZE", "Solicitud demasiado grande.", 413);
      }
      chunks.push(value);
    }
    let body: unknown;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      throw new AppError("BODY", "Revisa los datos de acceso.");
    }
    const input = inputSchema.parse(body);
    const result = await passwordAuth.login(
      input.email,
      input.password,
      runtime().adminEmail,
    );
    const response = NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
    response.cookies.set(PASSWORD_COOKIE, result.token, {
      ...cookieOptions(),
      maxAge: result.maxAge,
    });
    response.cookies.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
    return response;
  } catch (error) {
    return failure(error);
  }
}
