import { engine } from "@/server/engine";
import { runtime } from "@/server/config";
import { verifyGoogleCalendar } from "@/server/google";
import { json, failure } from "@/server/http";
import { checkOrigin, requireAdmin } from "@/server/security";
import { AppError } from "@/lib/model";

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    await requireAdmin();
    if (runtime().demo)
      throw new AppError("DEMO_ONLY", "La demo no comprueba conexiones reales.", 409);
    const app = await engine();
    const verifiedAt = await app.exclusive(verifyGoogleCalendar);
    return json({ verifiedAt });
  } catch (error) { return failure(error); }
}
