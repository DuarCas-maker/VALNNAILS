import { engine } from "@/server/engine";
import { runtime } from "@/server/config";
import { setupGoogle, setupGoogleCalendar, verifyGoogleCalendar } from "@/server/google";
import { BUSINESS_NAME } from "@/lib/branding";
import { initialState } from "@/lib/catalog";
import { json, failure } from "@/server/http";
import { checkOrigin, requireAdmin } from "@/server/security";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    await requireAdmin();
    if (runtime().demo) return json({ demo: true });
    const app = await engine();
    if (runtime().storageProvider === "supabase") {
      await app.exclusive(async () => {
        await setupGoogleCalendar(BUSINESS_NAME);
        await verifyGoogleCalendar();
      });
      return json({ calendarReady: true, storageReady: false });
    }
    await app.exclusive(() => setupGoogle(initialState()));
    await app.reload();
    await app.sync();
    return json({ connected: true });
  } catch (error) {
    return failure(error);
  }
}
