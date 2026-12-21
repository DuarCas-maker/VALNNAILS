import { engine } from "@/server/engine";
import { json, failure } from "@/server/http";
import { checkOrigin, requireAdmin } from "@/server/security";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    await requireAdmin();
    return json({ state: await (await engine()).sync() });
  } catch (error) {
    return failure(error);
  }
}
