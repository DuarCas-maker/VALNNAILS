import { randomUUID } from "node:crypto";
import type { Credentials } from "google-auth-library";
import { z } from "zod";
import type { EmailContent } from "@/lib/email-content";
import { GMAIL_SEND_SCOPE } from "@/lib/google-scopes";
import { businessName } from "@/lib/branding";
import { googleConfigured, runtime } from "./config";
import { googleStatus, requestGoogle } from "./google";
import { readPrivate } from "./local-files";

export class MailDeliveryError extends Error {
  constructor(public code: string, public disposition: "retry" | "failed" | "uncertain") {
    super(code);
  }
}
export function hasGmailScope(scope: string | undefined) {
  return new Set((scope || "").split(/\s+/)).has(GMAIL_SEND_SCOPE);
}
export async function gmailAuthorized() {
  if (runtime().demo || !runtime().emailEnabled || !googleConfigured()) return false;
  const credentials = await readPrivate<Credentials>("google-credentials.json");
  return !!credentials?.refresh_token && hasGmailScope(credentials.scope);
}
function encodedHeader(value: string) {
  const words: string[] = [];
  let part = "";
  for (const char of value.replace(/[\r\n]/g, " ")) {
    if (Buffer.byteLength(part + char) > 42) {
      words.push("=?UTF-8?B?" + Buffer.from(part).toString("base64") + "?=");
      part = "";
    }
    part += char;
  }
  if (part) words.push("=?UTF-8?B?" + Buffer.from(part).toString("base64") + "?=");
  return words.join("\r\n ");
}
const base64Body = (value: string) => Buffer.from(value).toString("base64").match(/.{1,76}/g)?.join("\r\n") || "";
export function gmailRaw(from: string, to: string, name: string, content: EmailContent, id: string, now: number) {
  if (!z.email().max(254).safeParse(from).success || !z.email().max(254).safeParse(to).success)
    throw new MailDeliveryError("INVALID_ADDRESS", "failed");
  const boundary = "valn-" + randomUUID();
  const messageId = id.replace(/[^a-zA-Z0-9.-]/g, "-");
  const lines = [
    `From: ${encodedHeader(businessName(name))} <${from}>`, `To: ${to}`, `Reply-To: ${from}`,
    `Subject: ${encodedHeader(content.subject)}`, `Date: ${new Date(now).toUTCString()}`,
    `Message-ID: <${messageId}@notifications.valnnails.invalid>`, "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`, "",
    `--${boundary}`, 'Content-Type: text/plain; charset="UTF-8"', "Content-Transfer-Encoding: base64", "", base64Body(content.text),
    `--${boundary}`, 'Content-Type: text/html; charset="UTF-8"', "Content-Transfer-Encoding: base64", "", base64Body(content.html),
    `--${boundary}--`, "",
  ];
  return Buffer.from(lines.join("\r\n")).toString("base64url");
}

export function classifyMailError(error: unknown): MailDeliveryError {
  if (error instanceof MailDeliveryError) return error;
  const status = googleStatus(error);
  const reason = (error as { response?: { data?: { error?: { errors?: { reason?: string }[] } } } })
    ?.response?.data?.error?.errors?.[0]?.reason;
  if (status === 429 || (status && status >= 500) || (status === 403 && ["rateLimitExceeded", "userRateLimitExceeded"].includes(reason || "")))
    return new MailDeliveryError("RATE_OR_SERVICE", "retry");
  if (status && status >= 400 && status < 500)
    return new MailDeliveryError(status === 401 || status === 403 ? "GMAIL_ACCESS" : "GMAIL_REJECTED", "failed");
  return new MailDeliveryError("DELIVERY_UNKNOWN", "uncertain");
}

type GmailRequest = (url: string, data: { raw: string }) => Promise<{ id?: string }>;
export async function sendGmail(
  from: string, to: string, name: string, content: EmailContent, id: string, now: number,
  request: GmailRequest = (url, data) => requestGoogle(url, "POST", data),
) {
  // The POST intentionally has no transport retry or top-level `id` field.
  const raw = gmailRaw(from, to, name, content, id, now);
  try {
    const result = await request("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", { raw });
    if (!result.id) throw new MailDeliveryError("DELIVERY_UNKNOWN", "uncertain");
  } catch (error) {
    throw classifyMailError(error);
  }
}
