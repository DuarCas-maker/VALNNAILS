import { after } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { resources } from "@/server/google";
import { engine } from "@/server/engine";
import { atomicJson, dataPath } from "@/server/local-files";
export async function POST(request: Request) {
  const watch = (await resources())?.watch,
    token = request.headers.get("x-goog-channel-token") || "";
  if (
    !watch ||
    watch.id !== request.headers.get("x-goog-channel-id") ||
    watch.resourceId !== request.headers.get("x-goog-resource-id") ||
    token.length !== watch.token.length ||
    !timingSafeEqual(Buffer.from(token), Buffer.from(watch.token))
  )
    return new Response(null, { status: 403 });
  await atomicJson(dataPath("calendar-dirty.json"), { at: Date.now() });
  after(async () => {
    try {
      await (await engine()).sync();
    } catch {
      /* Periodic recovery retries without logging payloads. */
    }
  });
  return new Response(null, { status: 204 });
}
