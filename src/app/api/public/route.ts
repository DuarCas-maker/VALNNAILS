import { publicInfo } from "@/server/public";
import { json, failure } from "@/server/http";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return json(await publicInfo());
  } catch (error) {
    return failure(error);
  }
}
