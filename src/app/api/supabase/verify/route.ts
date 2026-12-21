import { engine } from "@/server/engine";
import { runtime } from "@/server/config";
import { json, failure } from "@/server/http";
import { checkOrigin, requireAdmin } from "@/server/security";
import { supabaseStore } from "@/server/supabase";
import { AppError } from "@/lib/model";

export async function POST(request: Request) {
  try {
    checkOrigin(request); await requireAdmin();
    if (runtime().demo || runtime().storageProvider !== "supabase")
      throw new AppError("SUPABASE_MODE", "Esta instalación no utiliza Supabase.", 409);
    const result = await supabaseStore.check();
    const app = await engine(); await app.reload(); await app.sync();
    return json({ storageReady: true, verifiedAt: result.verifiedAt });
  } catch (error) { return failure(error); }
}
