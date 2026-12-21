import { commandSchema } from "@/lib/validation";
import { engine } from "@/server/engine";
import { resources } from "@/server/google";
import { runtime, googleConfigured } from "@/server/config";
import { json, failure } from "@/server/http";
import { checkOrigin, requireAdmin } from "@/server/security";
import { supabaseStatus } from "@/server/supabase";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const session = await requireAdmin(),
      view = await (await engine()).view(),
      r = runtime().demo ? null : await resources();
    return json({
      ...view,
      demo: runtime().demo,
      email: session.email,
      configured: googleConfigured(),
      connections: {
        storage: runtime().storageProvider,
        calendarCreated: !!r?.calendarId,
        calendarVerifiedAt: r?.calendarVerifiedAt || null,
        ...await supabaseStatus(),
      },
      links: r
        ? {
            ...(r.spreadsheetId && runtime().storageProvider === "google-sheets" ? {
              sheet: "https://docs.google.com/spreadsheets/d/" + r.spreadsheetId,
            } : {}),
            ...(r.calendarId ? { calendar:
              "https://calendar.google.com/calendar/u/0/r?cid=" +
              encodeURIComponent(r.calendarId),
            } : {}),
          }
        : null,
    });
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const session = await requireAdmin();
    const input = commandSchema.parse(await request.json());
    return json({
      state: await (
        await engine()
      ).command(input.revision, input.command, session.email),
    });
  } catch (error) {
    return failure(error);
  }
}
