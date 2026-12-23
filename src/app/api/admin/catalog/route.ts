import { z } from "zod";
import { catalogCreateSchema } from "@/lib/validation";
import { AppError } from "@/lib/model";
import { engine } from "@/server/engine";
import { failure, json } from "@/server/http";
import { checkOrigin, requireAdmin, limitedForm, validateImage, rateLimit, requestKey } from "@/server/security";

export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const session = await requireAdmin();
    rateLimit(requestKey(request, "catalog-create"), 30);
    const form = await limitedForm(request), raw = form.get("data"), file = form.get("photo");
    if (typeof raw !== "string" || raw.length > 10000) throw new AppError("BODY", "Revisa los datos del servicio.");
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { throw new AppError("BODY", "Revisa los datos del servicio."); }
    const input = z.object({ revision: z.number().int().min(0), command: catalogCreateSchema }).strict().parse(parsed);
    const photo = file instanceof File && file.size ? await validateImage(file) : undefined;
    const state = await (await engine()).command(input.revision, input.command, session.email, photo);
    return json({ state }, 201);
  } catch (error) { return failure(error); }
}
