import { engine } from "@/server/engine";
import { failure } from "@/server/http";
import { AppError } from "@/lib/model";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    if (!/^[a-zA-Z0-9-]{1,80}$/.test(id)) throw new AppError("NOT_FOUND", "No se encontró la imagen.", 404);
    const image = await (await engine()).catalogImage(id);
    return new Response(new Uint8Array(image.bytes), { headers: {
      "Content-Type": image.mime, "Content-Length": String(image.bytes.length),
      "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=60",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    } });
  } catch (error) { return failure(error); }
}
