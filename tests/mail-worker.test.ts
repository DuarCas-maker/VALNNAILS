import { test } from "node:test";
import assert from "node:assert/strict";
import { MailQueue } from "../src/server/mail-queue";
import { MailWorker, type MailWorkerOptions } from "../src/server/notifications";
import { MailDeliveryError } from "../src/server/gmail";
import type { MailJob } from "../src/lib/notification-status";
import { initialState } from "../src/lib/catalog";
import { notificationBackgroundMode } from "../src/lib/notification-status";
import { EMAIL_PREVIEW_NOW as now, emailAppointment, emailPreviewState } from "./fixtures/email-preview";

const options: MailWorkerOptions = { enabled: true, demo: false, appUrl: "https://agenda.example.test", adminEmail: "admin@example.test" };
function fixture() {
  let saved: MailJob[] = [];
  const storage = { read: async () => structuredClone(saved), write: async (jobs: MailJob[]) => { saved = structuredClone(jobs); } };
  return { queue: new MailQueue(storage), storage, saved: () => structuredClone(saved) };
}
test("correo de producción: EMAIL_ENABLED inicia solo correo aunque el barrido general esté pausado", () => {
  assert.equal(notificationBackgroundMode({ NODE_ENV: "production", EMAIL_ENABLED: "true", START_BACKGROUND_JOBS: "false" }), "mail");
  assert.equal(notificationBackgroundMode({ NODE_ENV: "production", EMAIL_ENABLED: "false", START_BACKGROUND_JOBS: "false" }), "off");
  assert.equal(notificationBackgroundMode({ NODE_ENV: "development", EMAIL_ENABLED: "true", START_BACKGROUND_JOBS: "false" }), "off");
  assert.equal(notificationBackgroundMode({ NODE_ENV: "production", EMAIL_ENABLED: "true", START_BACKGROUND_JOBS: "true" }), "shared");
});
test("informe de prueba: clave única, destinatario inmutable y envío separado del resumen automático", async () => {
  const f = fixture(), state = emailPreviewState(), sent: { to: string; subject: string }[] = [];
  const key = "10000000-0000-4000-8000-000000000001";
  const job = await f.queue.enqueueTestReport(key, "prueba@example.test", now);
  await f.queue.enqueueTestReport(key, "prueba@example.test", now);
  await assert.rejects(f.queue.enqueueTestReport(key, "otra@example.test", now), /otro destinatario/);
  const worker = new MailWorker(f.queue, async (to, content) => { sent.push({ to, subject: content.subject }); });
  await worker.run(state, now, options);
  assert.equal(sent.filter(item => item.to === "prueba@example.test").length, 1);
  assert.equal(sent.filter(item => item.to === options.adminEmail).length, 1);
  assert.match(sent[0].subject, /^Prueba · /);
  assert.equal((await f.queue.list()).find(item => item.id === job.id)!.status, "sent");
  await worker.run(state, now + 60_000, options);
  assert.equal(sent.length, 2);
});
test("informe de prueba: admite día vacío, respeta demo y omite pruebas obsoletas", async () => {
  const f = fixture(), clock = now - 3600_000;
  let calls = 0;
  await f.queue.enqueueTestReport("fresh", "prueba@example.test", clock);
  await f.queue.enqueueTestReport("old", "prueba@example.test", clock - 86400_000);
  const worker = new MailWorker(f.queue, async (to, content) => { calls++; assert.equal(to, "prueba@example.test"); assert.match(content.text, /Sin atenciones registradas/); });
  await worker.run(initialState(), clock, { ...options, demo: true });
  assert.equal(calls, 0);
  await worker.run(initialState(), clock, options);
  assert.equal(calls, 1);
  assert.equal((await f.queue.list()).find(item => item.reference === "old")!.status, "skipped");
});
test("confirmación de prueba: plantilla inmutable, envío único y datos de negocio intactos", async () => {
  const f = fixture(), state = emailPreviewState(), before = structuredClone(state), clock = now - 3600_000;
  const job = await f.queue.enqueueTestReport("confirmation-sample", "prueba@example.test", clock, "confirmation");
  await f.queue.enqueueTestReport("confirmation-sample", "prueba@example.test", clock, "confirmation");
  await assert.rejects(f.queue.enqueueTestReport("confirmation-sample", "prueba@example.test", clock), /tipo de correo/);
  let calls = 0;
  const worker = new MailWorker(f.queue, async (to, content) => {
    calls++; assert.equal(to, "prueba@example.test");
    assert.match(content.subject, /^Prueba · Tu cita está confirmada/);
    assert.match(content.html, /Confirmación de prueba/);
    assert.match(content.text, /No se ha creado ninguna cita/);
  });
  await worker.run(state, clock, options);
  await worker.run(state, clock + 60_000, options);
  assert.equal(calls, 1);
  assert.equal((await f.queue.list()).find(item => item.id === job.id)!.status, "sent");
  assert.deepEqual(state, before);
});
test("worker correo: horario Colombia, omisión de vacíos y resumen único tras reinicio", async () => {
  const f = fixture(), sent: string[] = [], state = emailPreviewState();
  const worker = new MailWorker(f.queue, async to => { sent.push(to); });
  await worker.run(state, now - 1, options); assert.equal((await f.queue.list()).length, 0);
  await worker.run(state, now, options); assert.deepEqual(sent, [options.adminEmail]);
  await worker.run(state, now + 60000, options); assert.equal(sent.length, 1);
  const restarted = new MailWorker(new MailQueue(f.storage), async to => { sent.push(to); });
  await restarted.run(state, now + 120000, options); assert.equal(sent.length, 1);
  const empty = fixture();
  await new MailWorker(empty.queue, async () => { assert.fail("No debe enviar un resumen vacío"); }).run(initialState(), now, options);
  assert.equal((await empty.queue.list())[0].status, "skipped");
});
test("worker correo: confirmación única, sin esperar abono, incluso al encolar concurrentemente", async () => {
  const f = fixture(), state = emailPreviewState(), appointment = state.appointments[0];
  await Promise.all(Array.from({ length: 12 }, () => f.queue.enqueue("confirmation", appointment.id, now - 3600_000)));
  assert.equal((await f.queue.list()).length, 1);
  const sent: string[] = [];
  const worker = new MailWorker(f.queue, async (to, content) => { sent.push(to); assert(content.text.includes("cita")); });
  await worker.run(state, now - 3600_000, options);
  assert.deepEqual(sent, [appointment.email]);
  await worker.run(state, now - 3500_000, options); assert.equal(sent.length, 1);
});
test("worker correo: recupera sending como incierto y requiere aceptar duplicado para reintentar", async () => {
  const f = fixture();
  const job = await f.queue.enqueue("confirmation", "appointment", now);
  await f.queue.update(job.id, { status: "sending", attempts: 1 });
  const restarted = new MailQueue(f.storage);
  assert.equal((await restarted.list())[0].status, "uncertain");
  await assert.rejects(restarted.retry(job.id, false, now), /Enviados/);
  await restarted.retry(job.id, true, now);
  assert.equal((await restarted.list())[0].status, "pending");
  await restarted.update(job.id, { status: "sent" });
  await assert.rejects(restarted.retry(job.id, true, now), /reintento manual/);
});
test("worker correo: 429 se reintenta con backoff y se detiene al quinto intento", async () => {
  const f = fixture(), state = emailPreviewState();
  const job = await f.queue.enqueue("confirmation", state.appointments[0].id, now - 3600_000);
  let calls = 0;
  const worker = new MailWorker(f.queue, async () => { calls++; throw new MailDeliveryError("RATE_OR_SERVICE", "retry"); });
  let clock = now - 3600_000;
  for (let attempt = 1; attempt <= 5; attempt++) {
    await worker.run(state, clock, options);
    const saved = (await f.queue.list()).find(item => item.id === job.id)!;
    assert.equal(saved.attempts, attempt);
    assert.equal(saved.status, attempt === 5 ? "failed" : "pending");
    await worker.run(state, clock + 1, options); assert.equal(calls, attempt);
    clock = saved.nextAttemptAt;
  }
  await worker.run(state, clock, options); assert.equal(calls, 5);
  await f.queue.retry(job.id, false, clock);
  assert.equal((await f.queue.list())[0].attempts, 0);
});
test("worker correo: timeout no se repite, demo/flag apagado no envían y obsoletos se omiten", async () => {
  const f = fixture(), state = emailPreviewState();
  await f.queue.enqueue("confirmation", state.appointments[0].id, now);
  let calls = 0;
  const worker = new MailWorker(f.queue, async () => { calls++; throw new Error("TIMEOUT"); });
  await worker.run(state, now, { ...options, demo: true });
  await worker.run(state, now, { ...options, enabled: false });
  assert.equal(calls, 0);
  await worker.run(state, now - 1, options);
  // Job isn't due before its enqueue timestamp.
  assert.equal(calls, 0);
  await worker.run(state, now, options);
  assert.equal((await f.queue.list()).find(job => job.kind === "confirmation")!.status, "uncertain");
  const before = calls;
  await worker.run(state, now + 60000, options); assert.equal(calls, before);
  const old = fixture();
  await old.queue.enqueue("digest", "2026-12-22", now - 86400_000);
  await old.queue.enqueue("confirmation", state.appointments.find(a => a.status === "cancelled")!.id, now - 3600_000);
  await old.queue.enqueue("confirmation", "pasada", now - 3600_000);
  await new MailWorker(old.queue, async () => { assert.fail("No enviar avisos obsoletos"); }).run(state, now - 3600_000, options);
  assert((await old.queue.list()).every(job => job.status === "skipped"));
});
test("worker correo: dos ejecuciones no duplican y una reserva nueva se encola durante la red", async () => {
  const f = fixture(), state = emailPreviewState();
  const clock = now - 3600_000;
  await f.queue.enqueue("confirmation", state.appointments[0].id, clock);
  let resolveSend!: () => void;
  const sending = new Promise<void>(resolve => { resolveSend = resolve; });
  let markEntered!: () => void;
  const entered = new Promise<void>(resolve => { markEntered = resolve; });
  let calls = 0;
  const worker = new MailWorker(f.queue, async () => { calls++; markEntered(); await sending; });
  const running = worker.run(state, clock, options);
  await entered;
  await worker.run(state, clock, options);
  await f.queue.enqueue("confirmation", state.appointments[1].id, clock);
  resolveSend(); await running;
  assert.equal(calls, 1);
  assert.equal((await f.queue.list()).length, 2);
  await worker.run(state, clock, options); assert.equal(calls, 2);
});
test("worker correo: límite de cinco por pasada y fallo al persistir éxito no causa otro POST", async () => {
  const f = fixture(), state = initialState(), clock = now - 3600_000;
  for (let index = 0; index < 7; index++) {
    state.appointments.push(emailAppointment("id-" + index, "2026-12-24T12:00:00-05:00"));
    await f.queue.enqueue("confirmation", "id-" + index, clock);
  }
  let calls = 0;
  const worker = new MailWorker(f.queue, async () => { calls++; });
  await worker.run(state, clock, options); assert.equal(calls, 5);
  await worker.run(state, clock, options); assert.equal(calls, 7);
  let saved: MailJob[] = [], failSent = true;
  const queue = new MailQueue({ read: async () => saved, write: async jobs => {
    if (jobs.some(job => job.status === "sent") && failSent) { failSent = false; throw new Error("DISK_FAILURE"); }
    saved = structuredClone(jobs);
  } });
  await queue.enqueue("confirmation", state.appointments[0].id, clock);
  const second = new MailWorker(queue, async () => { calls++; });
  await assert.rejects(second.run(state, clock, options), /DISK_FAILURE/);
  assert.equal(calls, 8);
  await second.run(state, clock, options); assert.equal(calls, 8);
  assert.equal((await queue.list())[0].status, "uncertain");
});
