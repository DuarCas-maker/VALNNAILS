import { test } from "node:test";
import assert from "node:assert/strict";
import { buildConfirmationEmail, buildDailyEmail, buildTestConfirmationEmail, dailyEmailReport } from "../src/lib/email-content";
import { initialState } from "../src/lib/catalog";
import { ADMIN_CHECKOUT_PATH, ADMIN_UNPAID_RECORDS_PATH, adminDestination, adminView } from "../src/lib/admin-navigation";
import { CALENDAR_SCOPE, GMAIL_SEND_SCOPE, googleScopes, hasRequiredGoogleScopes } from "../src/lib/google-scopes";
import { EMAIL_PREVIEW_NOW as now, emailAppointment, emailPreviewState } from "./fixtures/email-preview";

test("correos: resumen usa fechas Colombia y separa gestión de agendamiento y cobro realizado", () => {
  const state = emailPreviewState(), before = structuredClone(state);
  const report = dailyEmailReport(state, now);
  assert.equal(report.today, "2026-12-23"); assert.equal(report.tomorrow, "2026-12-24");
  assert.deepEqual(report.records.map(r => r.id), ["hoy", "sin-cita"]);
  assert.deepEqual(report.appointments.map(a => a.id), ["mañana-temprano", "mañana-tarde"]);
  assert.deepEqual(new Set(report.checkout.map(a => a.id)), new Set(["pasada", "hoy"]));
  assert.deepEqual(report.unpaidRecords.map(record => record.id), ["ayer", "sin-cita", "hoy"]);
  assert.deepEqual(report.totals, { services: 2, valueCOP: 100000, collectedCOP: 60000, balanceCOP: 40000 });
  assert.deepEqual(state, before);
  const email = buildDailyEmail(state, now, "https://agenda.example.test")!;
  assert(email.html.includes("https://agenda.example.test" + ADMIN_CHECKOUT_PATH));
  assert(email.html.includes("Pendientes por gestionar agendamiento"));
  assert(email.html.includes("Ver todos los pendientes"));
  assert(email.text.includes("PENDIENTES POR GESTIONAR AGENDAMIENTO"));
  assert(email.text.includes("Ver todos los pendientes: https://agenda.example.test" + ADMIN_CHECKOUT_PATH));
  assert.match(email.html, /2<\/strong> citas listas para terminar la gestión/);
  assert.match(email.html, /3<\/strong> atenciones realizadas pendientes de pago/);
  assert(email.html.includes("https://agenda.example.test" + ADMIN_UNPAID_RECORDS_PATH));
  assert(email.text.includes("Ver servicios realizados: https://agenda.example.test" + ADMIN_UNPAID_RECORDS_PATH));
  assert(!/pago/i.test(email.html.split("Pendientes por gestionar agendamiento")[1].split("Pendientes de pago")[0]));
  assert(!/pago/i.test(email.text.split("PENDIENTES POR GESTIONAR AGENDAMIENTO")[1].split("PENDIENTES DE PAGO")[0]));
  assert(email.text.includes("pasada")); assert(email.text.includes("2026"));
  assert(!email.html.includes("+573000000000")); assert(!email.html.includes("clienta@example.test"));
  assert(!email.html.includes("private-receipt")); assert(!email.text.includes("Anulada"));
});
test("correos: saldos históricos bastan para informar; cuenta atenciones, escapa datos y maneja singular y vacío", () => {
  const state = emailPreviewState(), record = state.records[3];
  record.name = 'Ejemplo <script> & nombre';
  record.lines.push({ ...record.lines[0], id: "second-line", baseCOP: 10000, extraCOP: 0 });
  state.records = [record]; state.appointments = [];
  const before = structuredClone(state), report = dailyEmailReport(state, now);
  assert.equal(report.records.length, 0); assert.equal(report.unpaidRecords.length, 1); assert.equal(report.empty, false);
  const email = buildDailyEmail(state, now, "https://agenda.example.test")!;
  assert.match(email.html, /1<\/strong> atención realizada pendiente de pago/);
  assert.match(email.text, /martes 22 de diciembre de 2026/);
  assert.match(email.html, /Saldo pendiente:/);
  assert(email.html.includes("Ejemplo &lt;script&gt; &amp; nombre"));
  assert(!email.html.includes("<script>"));
  assert.deepEqual(state, before);
  record.collectedCOP = 60000;
  assert.equal(buildDailyEmail(state, now, "https://agenda.example.test"), null);
  const empty = buildDailyEmail(state, now, "https://agenda.example.test", true)!;
  assert.match(empty.html, /no hay citas listas para terminar la gestión/);
  assert.match(empty.html, /no hay atenciones pendientes de pago/);
});
test("confirmación de prueba: usa la plantilla real con datos ficticios sin mutar citas, pagos ni eventos", () => {
  const state = emailPreviewState(), before = structuredClone(state);
  const content = buildTestConfirmationEmail(state, "sample-id", now);
  assert.match(content.html, /Confirmación de prueba/);
  assert.match(content.html, /datos ficticios/);
  assert.match(content.html, /No se ha creado ninguna cita/);
  assert.match(content.text, /Clienta de prueba/);
  assert.match(content.text, /10:00/);
  assert.match(content.text, /jueves 24 de diciembre de 2026/);
  assert(!content.html.includes(state.appointments[0].name));
  assert(!content.text.includes(state.appointments[0].phone));
  assert.deepEqual(state, before);
});
test("correos: totales históricos, uñas ya incluidas, abonos solo verificados y excedentes", () => {
  const state = emailPreviewState(), record = state.records[0];
  state.records = [record]; record.appointmentId = "linked";
  record.lines = [{ ...record.lines[0], category: "Remiendos", quantity: 5, baseCOP: 50000, extraCOP: 10000 }];
  record.collectedCOP = 40000;
  const base = state.payments[0];
  state.payments = [{ ...base, id: "verified", status: "verified", recordId: record.id, appointmentId: "linked", amountCOP: 30000 },
    { ...base, id: "ignored", recordId: record.id, appointmentId: "linked", amountCOP: 50000 }];
  assert.deepEqual(dailyEmailReport(state, now).totals, { services: 1, valueCOP: 60000, collectedCOP: 70000, balanceCOP: 0 });
});
test("correos: vacíos y cambio de año respetan día local incluso con timestamps UTC", () => {
  const state = initialState();
  assert.equal(buildDailyEmail(state, now, "https://agenda.example.test"), null);
  state.appointments = [emailAppointment("UTC-colombia", "2027-01-01T02:00:00Z"),
    emailAppointment("mañana", "2027-01-01T15:00:00Z")];
  const report = dailyEmailReport(state, Date.parse("2027-01-01T01:00:00Z"));
  assert.equal(report.today, "2026-12-31"); assert.equal(report.tomorrow, "2027-01-01");
  assert.deepEqual(report.appointments.map(a => a.id), ["mañana"]);
});
test("correos: confirmación distingue pendiente, verificado, rechazado y sin abono; escapa HTML", () => {
  const state = emailPreviewState(), item = state.appointments.find(a => a.id === "mañana-temprano")!;
  item.name = 'María <img src=x onerror="alert(1)"> & Ana';
  item.lines[0].name = "Manos <script>";
  const pending = buildConfirmationEmail(item, state.payments, "VALNNAILS");
  assert.match(pending.text, /Abono pendiente de revisión/);
  assert(!pending.text.includes("Abono verificado")); assert(!pending.html.includes("<img"));
  assert(pending.html.includes("&lt;script&gt;")); assert(pending.html.includes("María"));
  assert(!pending.html.includes("private-receipt"));
  assert.match(buildConfirmationEmail(item, []).text, /No registraste un abono/);
  assert.match(buildConfirmationEmail(item, [{ ...state.payments[0], status: "verified" }]).text, /Abono verificado/);
  assert.match(buildConfirmationEmail(item, [{ ...state.payments[0], status: "rejected" }]).text, /Abono rechazado/);
  assert.throws(() => buildDailyEmail(state, now, "javascript:alert(1)"), /EMAIL_URL/);
});
test("correos: OAuth opcional solo añade gmail.send y el destino administrativo es cerrado", () => {
  assert(!googleScopes("supabase").includes(GMAIL_SEND_SCOPE));
  const scopes = googleScopes("supabase", true);
  assert(scopes.includes(GMAIL_SEND_SCOPE)); assert.equal(scopes.length, 5);
  assert(hasRequiredGoogleScopes(CALENDAR_SCOPE, "supabase"));
  assert.equal(adminDestination("checkout"), ADMIN_CHECKOUT_PATH);
  assert.equal(adminDestination("unpaid-records"), ADMIN_UNPAID_RECORDS_PATH);
  assert.equal(adminView("unpaid-records"), "unpaid-records");
  assert.equal(adminView("checkout"), "checkout");
  for (const value of [undefined, null, {}, "https://evil.example", "//evil.example", ["checkout"], ["unpaid-records"], "/admin?view=checkout", ADMIN_UNPAID_RECORDS_PATH]) {
    assert.equal(adminDestination(value), "/admin");
    assert.equal(adminView(value), undefined);
  }
});
