import { test } from "node:test";
import assert from "node:assert/strict";
import { gmailRaw, sendGmail, classifyMailError, hasGmailScope, MailDeliveryError } from "../src/server/gmail";
import { GMAIL_SEND_SCOPE } from "../src/lib/google-scopes";
const now = Date.parse("2026-12-23T20:00:00-05:00");
const content = { subject: "Tu próxima visita, María", text: "Mañana · Polygel", html: "<h1>Mañana · Polygel</h1>" };

test("Gmail: MIME UTF-8 multipart, base64url, destinatario único y Message-ID estable", () => {
  const make = () => gmailRaw("admin@example.test", "clienta@example.test", "VALNNAILS", content, "confirmation:1234", now);
  const raw = make(); assert.match(raw, /^[A-Za-z0-9_-]+$/);
  const decoded = Buffer.from(raw, "base64url").toString();
  assert.match(decoded, /To: clienta@example.test\r\n/); assert.match(decoded, /multipart\/alternative/);
  assert.match(decoded, /Message-ID: <confirmation-1234@notifications.valnnails.invalid>/);
  assert.match(decoded, /text\/plain/); assert.match(decoded, /text\/html/);
  assert(decoded.includes(Buffer.from(content.text).toString("base64")));
  assert(decoded.includes(Buffer.from(content.html).toString("base64")));
  assert(!decoded.includes("Bcc:")); assert(!decoded.includes("Content-Disposition: attachment"));
  assert.match(Buffer.from(make(), "base64url").toString(), /Message-ID: <confirmation-1234@notifications.valnnails.invalid>/);
});
test("Gmail: direcciones y headers no permiten inyección; nombres largos conservan Unicode", () => {
  assert.throws(() => gmailRaw("admin@example.test", "a@example.test\r\nBcc: x@example.test", "Marca", content, "id", now), /INVALID_ADDRESS/);
  const decoded = Buffer.from(gmailRaw("admin@example.test", "clienta@example.test", "É".repeat(80) + "\r\nBcc: evil", { ...content, subject: "Cita\r\nBcc: evil" }, "id", now), "base64url").toString();
  assert(!decoded.includes("\r\nBcc:"));
  for (const match of decoded.matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g)) {
    assert(match[0].length <= 75); assert(!Buffer.from(match[1], "base64").toString().includes("�"));
  }
});
test("Gmail: contrato POST raw no añade id que active reintentos del transporte", async () => {
  let calls = 0;
  await sendGmail("admin@example.test", "clienta@example.test", "Marca", content, "id", now, async (url, data) => {
    calls++; assert.equal(url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    assert.deepEqual(Object.keys(data), ["raw"]); return { id: "gmail-synthetic" };
  });
  assert.equal(calls, 1);
  await assert.rejects(sendGmail("admin@example.test", "clienta@example.test", "Marca", content, "id", now, async () => { calls++; throw new Error("synthetic-secret-no-output"); }),
    (error: unknown) => error instanceof MailDeliveryError && error.disposition === "uncertain" && !error.message.includes("synthetic-secret"));
  assert.equal(calls, 2);
});
test("Gmail: recuperables, permisos y resultado ambiguo se distinguen sin filtrar proveedor", async () => {
  assert.equal(classifyMailError({ response: { status: 429 } }).disposition, "retry");
  assert.equal(classifyMailError({ response: { status: 503 } }).disposition, "retry");
  assert.equal(classifyMailError({ response: { status: 403, data: { error: { errors: [{ reason: "userRateLimitExceeded" }] } } } }).disposition, "retry");
  assert.equal(classifyMailError({ response: { status: 403 } }).disposition, "failed");
  assert.equal(classifyMailError(new Error("timeout")).disposition, "uncertain");
  assert.equal(hasGmailScope("openid " + GMAIL_SEND_SCOPE), true);
  assert.equal(hasGmailScope(undefined), false);
  await assert.rejects(sendGmail("admin@example.test", "clienta@example.test", "Marca", content, "id", now, async () => ({})), /DELIVERY_UNKNOWN/);
});
