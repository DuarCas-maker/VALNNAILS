import { after } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/model";
import { runtime } from "@/server/config";
import { json, failure } from "@/server/http";
import { checkOrigin, requireAdmin, rateLimit, requestKey } from "@/server/security";
import { mailQueue } from "@/server/mail-queue";
import { notificationStatus, runNotifications } from "@/server/notifications";
import { gmailAuthorized } from "@/server/gmail";

export const dynamic = "force-dynamic";
const retrySchema = z.object({
  id: z.string().max(80).regex(/^((confirmation|test-report):[a-f0-9-]{36}|digest:\d{4}-\d{2}-\d{2})$/),
  acknowledgeDuplicateRisk: z.boolean().optional(),
}).strict();
const commandSchema = z.union([retrySchema, z.object({
  type: z.enum(["test-report", "test-confirmation"]), key: z.uuid(), to: z.string().trim().max(254).pipe(z.email()),
}).strict()]);

export async function GET() {
  try {
    await requireAdmin();
    return json(await notificationStatus());
  } catch (error) { return failure(error); }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    await requireAdmin();
    rateLimit(requestKey(request, "mail-retry"), 10);
    if (runtime().demo || !runtime().emailEnabled)
      throw new AppError("MAIL_DISABLED", "Los correos automáticos están desactivados.", 409);
    if (Number(request.headers.get("content-length") || 0) > 1024)
      throw new AppError("BODY_SIZE", "Solicitud demasiado grande.", 413);
    const reader = request.body?.getReader();
    if (!reader) throw new AppError("BODY", "Faltan los datos del correo.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 1024) {
        await reader.cancel();
        throw new AppError("BODY_SIZE", "Solicitud demasiado grande.", 413);
      }
      chunks.push(value);
    }
    let body: unknown;
    try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch { throw new AppError("BODY", "Revisa los datos del correo."); }
    const input = commandSchema.parse(body);
    if ("type" in input) {
      if (!await gmailAuthorized()) throw new AppError("GMAIL_ACCESS", "Autoriza Gmail antes de enviar una prueba.", 409);
      const job = await mailQueue().enqueueTestReport(input.key, input.to, Date.now(), input.type === "test-confirmation" ? "confirmation" : undefined);
      // Let the periodic worker send it; this also checks automatic processing.
      return json({ ok: true, id: job.id, status: job.status }, 202);
    }
    await mailQueue().retry(input.id, input.acknowledgeDuplicateRisk === true, Date.now());
    after(async () => {
      try { await runNotifications(); } catch { /* Background worker resumes the queue. */ }
    });
    return json({ ok: true });
  } catch (error) { return failure(error); }
}
