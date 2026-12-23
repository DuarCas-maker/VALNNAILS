import { engine } from "@/server/engine";
import { requireAdmin } from "@/server/security";
import { failure } from "@/server/http";
import { receiptResponse } from "@/server/receipt-response";
export const dynamic = "force-dynamic";
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    if (!/^[a-zA-Z0-9_-]{10,150}$/.test(id))
      return new Response(null, { status: 404 });
    const file = await (await engine()).download(id);
    return receiptResponse(file, new URL(request.url).searchParams.get("download") === "1");
  } catch (error) {
    return failure(error);
  }
}
