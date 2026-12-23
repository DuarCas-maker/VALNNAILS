import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import { MailQueue, mailQueue } from "../src/server/mail-queue";
import { notificationStatus } from "../src/server/notifications";
import { readPrivate, savePrivate } from "../src/server/local-files";
import { gmailAuthorized } from "../src/server/gmail";
import { GMAIL_SEND_SCOPE } from "../src/lib/google-scopes";
import type { MailJob } from "../src/lib/notification-status";

test("correo persistente: archivo privado recupera pendientes/marcas y verifica autorización sin red", async t => {
  const keys = ["DATA_DIR", "TOKEN_ENCRYPTION_KEY", "SESSION_SECRET", "APP_URL", "APP_MODE", "EMAIL_ENABLED", "ADMIN_EMAIL", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "valnnails-mail-storage-"));
  t.after(async () => {
    for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; }
    const resolved = await fs.realpath(root), temporary = await fs.realpath(os.tmpdir());
    assert.equal(path.dirname(resolved).toLowerCase(), temporary.toLowerCase());
    assert(path.basename(resolved).startsWith("valnnails-mail-storage-"));
    await fs.rm(resolved, { recursive: true, force: true });
  });
  Object.assign(process.env, { DATA_DIR: root, TOKEN_ENCRYPTION_KEY: randomBytes(48).toString("base64url"), SESSION_SECRET: randomBytes(48).toString("base64url"),
    APP_MODE: "google", APP_URL: "https://agenda.example.test", EMAIL_ENABLED: "true", ADMIN_EMAIL: "admin@example.test",
    GOOGLE_CLIENT_ID: "synthetic-client", GOOGLE_CLIENT_SECRET: "synthetic-secret" });
  const storage = { read: () => readPrivate<MailJob[]>("email-queue.json"), write: (jobs: MailJob[]) => savePrivate("email-queue.json", jobs) };
  const queue = new MailQueue(storage), id = randomUUID(), now = Date.now();
  const job = await queue.enqueue("confirmation", id, now);
  const raw = await fs.readFile(path.join(root, "email-queue.json"), "utf8");
  assert(!raw.includes(id)); assert(!raw.includes("confirmation"));
  const restarted = new MailQueue(storage);
  assert.equal((await restarted.list())[0].id, job.id);
  await restarted.update(job.id, { status: "sent", sentAt: new Date(now).toISOString() });
  assert.equal((await new MailQueue(storage).enqueue("confirmation", id, now)).status, "sent");
  assert.equal(await gmailAuthorized(), false);
  await savePrivate("google-credentials.json", { refresh_token: "synthetic-not-a-real-token", scope: GMAIL_SEND_SCOPE });
  assert.equal(await gmailAuthorized(), true);
  process.env.APP_MODE = "demo"; process.env.APP_URL = "http://127.0.0.1:3000";
  assert.equal(await gmailAuthorized(), false);
  process.env.APP_MODE = "google"; process.env.APP_URL = "https://agenda.example.test"; process.env.EMAIL_ENABLED = "false";
  assert.equal(await gmailAuthorized(), false);
  process.env.EMAIL_ENABLED = "true"; process.env.GOOGLE_CLIENT_ID = "";
  assert.equal(await gmailAuthorized(), false);
  const testJob = await mailQueue().enqueueTestReport(randomUUID(), "destino-privado@example.test", now, "confirmation");
  await mailQueue().update(testJob.id, { status: "failed", errorCode: "GMAIL_ACCESS" });
  const status = await notificationStatus();
  assert.equal(status.lastTestReport?.id, testJob.id);
  assert.equal(status.lastTestReport?.template, "confirmation");
  assert(!JSON.stringify(status).includes("destino-privado@example.test"));
});
