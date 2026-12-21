import { engine } from "@/server/engine";
import { requireAdmin } from "@/server/security";
import { failure } from "@/server/http";
export const dynamic = "force-dynamic";
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    if (!/^[a-zA-Z0-9_-]{10,150}$/.test(id))
      return new Response(null, { status: 404 });
    const file = await (await engine()).download(id);
    return new Response(new Uint8Array(file.bytes), {
      headers: {
        "Content-Type": file.mime,
        "Content-Disposition": "inline; filename=comprobante",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    return failure(error);
  }
}
