import { bookingSchema } from "@/lib/validation";
import { after } from "next/server";
import { runNotifications } from "@/server/notifications";
import { AppError } from "@/lib/model";
import { engine } from "@/server/engine";
import { json, failure } from "@/server/http";
import {
  checkOrigin,
  limitedForm,
  rateLimit,
  requestKey,
  validateImage,
  acquireReservationUpload,
} from "@/server/security";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  let release: (() => void) | undefined;
  try {
    checkOrigin(request);
    rateLimit("all-bookings", 100);
    rateLimit(requestKey(request, "book"), 10);
    release = acquireReservationUpload();
    const form = await limitedForm(request),
      raw = form.get("data");
    if (typeof raw !== "string" || raw.length > 10000)
      throw new AppError("BODY", "Faltan los datos de la reserva.");
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new AppError("BODY", "Los datos de la reserva no son válidos.");
    }
    const input = bookingSchema.parse(parsed),
      file = form.get("receipt");
    if (input.depositCOP > 0 && !(file instanceof File))
      throw new AppError(
        "RECEIPT_REQUIRED",
        "Adjunta el comprobante del abono.",
      );
    const receipt =
        file instanceof File && file.size
          ? await validateImage(file)
          : undefined,
      item = await (await engine()).book(input, receipt);
    after(async () => {
      try {
        await runNotifications();
      } catch {
        // The durable queue is recovered by the background worker.
      }
    });
    return json(
      {
        id: item.id,
        start: item.start,
        end: item.end,
        status: item.status,
        services: item.lines.map((l) => ({
          category: l.category,
          name: l.name,
          baseCOP: l.baseCOP,
          durationMin: l.durationMin,
        })),
      },
      201,
    );
  } catch (error) {
    return failure(error);
  } finally {
    release?.();
  }
}
