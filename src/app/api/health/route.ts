import { runtime, googleConfigured } from "@/server/config";
import { json, failure } from "@/server/http";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return json({
      status: "ok",
      mode: runtime().mode,
      configured: googleConfigured(),
    });
  } catch (error) {
    return failure(error);
  }
}
