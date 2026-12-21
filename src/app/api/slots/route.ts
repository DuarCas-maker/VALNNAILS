import { slotsForDate } from "@/lib/domain";
import { AppError } from "@/lib/model";
import { engine } from "@/server/engine";
import { json, failure } from "@/server/http";
import { rateLimit, requestKey } from "@/server/security";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    rateLimit(requestKey(request, "slots"), 100);
    const query = new URL(request.url).searchParams,
      date = query.get("date") || "",
      ids = (query.get("services") || "").split(",").filter(Boolean),
      { state, connected } = await (await engine()).view();
    if (!connected)
      throw new AppError(
        "NOT_CONNECTED",
        "Las reservas no están disponibles en este momento.",
        503,
      );
    return json({ slots: slotsForDate(state, date, ids) });
  } catch (error) {
    return failure(error);
  }
}
