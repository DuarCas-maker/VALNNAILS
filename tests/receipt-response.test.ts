import { test } from "node:test";
import assert from "node:assert/strict";
import { receiptResponse } from "../src/server/receipt-response";

test("comprobante: vista y descarga conservan bytes, MIME, privacidad y extensión", async () => {
  for (const [mime, extension] of [["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"]]) {
    const bytes = Buffer.from([1, 2, 3]);
    for (const download of [false, true]) {
      const response = receiptResponse({ mime, bytes }, download);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("content-type"), mime);
      assert.equal(response.headers.get("content-disposition"), `${download ? "attachment" : "inline"}; filename="comprobante.${extension}"`);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
      assert.equal(response.headers.get("content-security-policy"), "default-src 'none'; sandbox");
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
    }
  }
});

test("comprobante: no entrega HTML, SVG, MIME manipulados o archivos vacíos", () => {
  for (const mime of ["text/html", "image/svg+xml", "image/png\r\nX-Test: unsafe", "__proto__", "constructor"])
    assert.throws(() => receiptResponse({ mime, bytes: Buffer.from("unsafe") }));
  assert.throws(() => receiptResponse({ mime: "image/png", bytes: Buffer.alloc(0) }));
});
