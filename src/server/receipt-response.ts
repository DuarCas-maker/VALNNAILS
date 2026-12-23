import { AppError } from "@/lib/model";

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function receiptResponse(file: { mime: string; bytes: Buffer }, download = false) {
  const extension = Object.hasOwn(extensions, file.mime) ? extensions[file.mime] : undefined;
  if (!extension || !file.bytes.length)
    throw new AppError("FILE_TYPE", "No se pudo abrir la imagen del comprobante.", 409);
  return new Response(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="comprobante.${extension}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
