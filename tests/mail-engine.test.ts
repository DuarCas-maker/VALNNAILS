import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";
import { Engine } from "../src/server/engine";
import { initialState } from "../src/lib/catalog";
import type { Provider } from "../src/server/provider";
import { MailQueue } from "../src/server/mail-queue";
import type { MailJob } from "../src/lib/notification-status";

test("correo + Engine: diario recupera encolado sin duplicar y una reserva repetida no envía de nuevo", async t => {
  const original = process.env.EMAIL_ENABLED;
  process.env.EMAIL_ENABLED = "true";
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "valnnails-mail-engine-"));
  t.after(async () => {
    if (original === undefined) delete process.env.EMAIL_ENABLED; else process.env.EMAIL_ENABLED = original;
    const resolved = await fs.realpath(dir), temporary = await fs.realpath(os.tmpdir());
    assert.equal(path.dirname(resolved).toLowerCase(), temporary.toLowerCase());
    assert(path.basename(resolved).startsWith("valnnails-mail-engine-"));
    await fs.rm(resolved, { recursive: true, force: true });
  });
  let state = initialState(true), fail = false, jobs: MailJob[] = [];
  state.settings.weekly.forEach(day => { day.intervals = [{ start: "09:00", end: "18:00" }]; });
  const queue = new MailQueue({ read: async () => jobs, write: async next => { jobs = structuredClone(next); } });
  const port: Provider = {
    ready: async () => true, read: async () => structuredClone(state),
    write: async next => { if (fail) { fail = false; throw new Error("REMOTE_FAILURE"); } state = structuredClone(next); },
    upsert: async () => {}, cancel: async () => {}, receiptId: async () => randomUUID(), upload: async () => {},
    download: async () => ({ mime: "image/png", bytes: Buffer.alloc(0) }),
    changes: async () => ({ events: [], full: false, busy: [] }), cursor: async () => {}, watch: async () => {},
  };
  const enqueue = async (id: string) => { await queue.enqueue("confirmation", id, Date.now()); };
  const journal = path.join(dir, "journal.json");
  const start = DateTime.now().setZone("America/Bogota").plus({ days: 2 }).set({ hour: 10, minute: 0, second: 0, millisecond: 0 }).toISO()!;
  const input = { key: randomUUID(), name: "Clienta sintética", phone: "+573000000000", email: "clienta@example.test", services: ["semi-manos"], start, depositCOP: 0 };
  const app = await new Engine(port, journal, enqueue).initialize();
  fail = true;
  await assert.rejects(app.book(input), /operación/);
  assert.equal(jobs.length, 1); assert.equal(state.appointments.length, 0);
  const restarted = await new Engine(port, journal, enqueue).initialize();
  const result = await restarted.book(input);
  assert.equal(state.appointments.length, 1); assert.equal(jobs.length, 1);
  assert.equal(jobs[0].reference, result.id);
  await fs.access(journal).then(() => assert.fail("Diario no recuperado"), () => {});
  await queue.update(jobs[0].id, { status: "sent" });
  await restarted.book(input); assert.equal(jobs.length, 1); assert.equal(jobs[0].status, "sent");
  const view = await restarted.view();
  await restarted.command(view.state.revision, { type: "appointment", key: randomUUID(), name: "Alta interna", phone: "+573000000000",
    start: DateTime.fromISO(start).plus({ days: 1 }).toISO()!, lines: [{ serviceId: "semi-manos", employeeId: null }], reason: "Prueba interna" }, "admin@example.test");
  assert.equal(jobs.length, 1);
});
