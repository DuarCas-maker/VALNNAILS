import { test } from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";
import { initialState } from "../src/lib/catalog";
import type { Appointment, RecordLine, ServiceLine, ServiceRecord } from "../src/lib/model";
import { buildStatistics, statisticsPresetRange, validateStatisticsRange } from "../src/lib/statistics";

const now = DateTime.fromISO("2026-12-23T10:00:00-05:00").toMillis();
const range = { from: "2026-12-01", to: "2026-12-31" };
function line(overrides: Partial<RecordLine> = {}): RecordLine {
  return { id: "line", serviceId: "semi-manos", category: "Semipermanente", name: "Manos", baseCOP: 50000,
    durationMin: 90, employeeId: null, extraCOP: 0, ...overrides };
}
function appointment(id: string, overrides: Partial<Appointment> = {}): Appointment {
  return { id, key: id, name: "Clienta ficticia", phone: "+5700000000", start: "2026-12-24T09:00:00-05:00",
    end: "2026-12-24T10:30:00-05:00", status: "confirmed", lines: [line()], conflicts: [],
    googleEventId: id, createdAt: "2026-11-01T00:00:00Z", updatedAt: "2026-11-01T00:00:00Z", ...overrides };
}
function record(id: string, overrides: Partial<ServiceRecord> = {}): ServiceRecord {
  return { id, appointmentId: null, name: "Clienta ficticia", phone: "+5700000000", date: "2026-12-22",
    lines: [line()], collectedCOP: 0, status: "active", createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z", ...overrides };
}

test("estadísticas: agendado solo incluye confirmed estrictamente futuras y actualiza el límite", () => {
  const state = initialState(true);
  state.appointments = [appointment("future"), appointment("past", { start: "2026-12-23T09:00:00-05:00" }),
    appointment("exact", { start: "2026-12-23T10:00:00-05:00" }), appointment("cancelled", { status: "cancelled" }),
    appointment("completed", { status: "completed" }), appointment("outside", { start: "2027-01-01T09:00:00-05:00" })];
  const report = buildStatistics(state, range, now);
  assert.equal(report.summary.scheduledCOP, 50000);
  assert.equal(report.summary.scheduledServices, 1);
  assert.equal(report.summary.performedCOP, 0);
  assert.equal(report.daily.find(d => d.date === "2026-12-24")?.scheduledCount, 1);
  assert.equal(buildStatistics(state, range, DateTime.fromISO(state.appointments[0].start).toMillis()).summary.scheduledServices, 0);
});

test("estadísticas: realizado requiere registro activo, incluye extras y atenciones sin reserva sin duplicar la cita", () => {
  const state = initialState(true);
  state.appointments = [appointment("done", { status: "completed" }), appointment("unrecorded", { start: "2026-12-20T09:00:00-05:00" })];
  state.records = [record("done", { appointmentId: "done", lines: [line({ baseCOP: 40000, extraCOP: 10000 })] }),
    record("walkin", { date: "2026-12-23", lines: [line({ baseCOP: 20000, extraCOP: 5000 })] }),
    record("annulled", { status: "annulled" }), record("outside", { date: "2026-11-30" })];
  const before = structuredClone(state);
  const report = buildStatistics(state, range, now);
  assert.equal(report.summary.performedCOP, 75000);
  assert.equal(report.summary.performedServices, 2);
  assert.equal(report.summary.attentions, 2);
  assert.equal(report.summary.averageCOP, 37500);
  assert.equal(report.summary.balanceCOP, 75000);
  assert.deepEqual(state, before);
});

test("estadísticas: fechas inclusivas y día Colombia independientemente de UTC y creación", () => {
  const state = initialState(true);
  state.appointments = [appointment("late", { start: "2026-12-25T02:00:00Z" }),
    appointment("next", { start: "2026-12-25T05:00:00Z" })];
  state.records = [record("a", { date: "2026-12-24" }), record("b", { date: "2026-12-25" })];
  const report = buildStatistics(state, { from: "2026-12-24", to: "2026-12-24" }, now);
  assert.equal(report.daily.length, 1);
  assert.equal(report.daily[0].scheduledCOP, 50000);
  assert.equal(report.daily[0].performedCOP, 50000);
  assert.equal(report.summary.attentions, 1);
});

test("estadísticas: Remiendos cuenta una atención de servicio, agrupa variantes y no multiplica importes nuevamente", () => {
  const state = initialState(true);
  const nails = (quantity: number): RecordLine => line({ serviceId: "remiendos", category: "Remiendos", name: `${quantity} uñas`,
    baseCOP: quantity * 10000, durationMin: quantity * 10, quantity, extraCOP: 5000 });
  state.appointments = [appointment("a", { lines: [nails(5)] }), appointment("b", { lines: [nails(3)] })];
  state.records = [record("r", { lines: [nails(5), line()] })];
  const report = buildStatistics(state, range, now);
  assert.equal(report.summary.scheduledCOP, 80000);
  assert.equal(report.summary.scheduledServices, 2);
  assert.equal(report.summary.scheduledNails, 8);
  assert.equal(report.summary.performedCOP, 105000);
  assert.equal(report.summary.performedServices, 2);
  assert.equal(report.summary.performedNails, 5);
  assert.equal(report.demand.service.length, 1);
  assert.equal(report.demand.service[0].count, 2);
  assert.equal(report.demand.service[0].label, "Remiendos");
});

test("estadísticas v2: modo Agendado aplica futuros a ambos rankings, categorías y equipo", () => {
  const state = initialState(true);
  const feet: ServiceLine = line({ serviceId: "semi-pies", name: "Pies" });
  state.appointments = [appointment("old", { status: "completed", lines: [feet] }),
    appointment("past", { start: "2026-12-20T09:00:00-05:00" }), appointment("future"),
    appointment("cancelled", { status: "cancelled" })];
  const report = buildStatistics(state, range, now);
  assert.equal(report.demand.category[0].count, 1);
  assert.equal(report.demand.service[0].id, "semi-manos");
  assert.equal(report.demand.service[0].count, 1);
  assert.equal(report.demand.service.length, 1);
  assert.equal(report.revenue.service[0].valueCOP, 50000);
  assert.equal(report.categories[0].sharePercent, 100);
  assert.equal(report.employees[0].count, 1);
  assert.equal(report.summary.scheduledServices, 1);
});

test("estadísticas: facturación histórica, participación y equipo incluyen inactivas y sin asignar", () => {
  const state = initialState(true);
  state.employees = [{ id: "old", name: "Profesional histórica", active: false }];
  state.records = [record("r", { lines: [line({ baseCOP: 10000, extraCOP: 10000, employeeId: "old" }),
    line({ serviceId: "rubber", category: "Base rubber", name: "Base rubber", baseCOP: 60000, extraCOP: 20000 })] })];
  state.services.find(s => s.id === "semi-manos")!.baseCOP = 999999;
  const report = buildStatistics(state, range, now, "performed");
  assert.equal(report.revenue.service[0].id, "rubber");
  assert.equal(report.revenue.service[0].valueCOP, 80000);
  assert.equal(report.categories[0].sharePercent, 80);
  assert.equal(report.categories[1].sharePercent, 20);
  assert.equal(report.employees.reduce((sum, e) => sum + e.valueCOP, 0), 100000);
  assert.equal(report.employees.find(e => e.label === "Sin asignar")?.count, 1);
  assert.match(report.employees.find(e => e.id === "old")!.label, /inactiva/);
});

test("estadísticas: saldo usa abonos verificados y pago adicional, sin duplicar relación cita/registro ni créditos", () => {
  const state = initialState(true);
  state.records = [record("r", { appointmentId: "a", collectedCOP: 10000 }),
    record("credit", { collectedCOP: 100000 })];
  state.payments = [
    { id: "verified", appointmentId: "a", recordId: "r", amountCOP: 15000, receiptId: null, status: "verified", createdAt: "", updatedAt: "" },
    { id: "pending", appointmentId: "a", recordId: "r", amountCOP: 20000, receiptId: null, status: "pending", createdAt: "", updatedAt: "" },
    { id: "rejected", appointmentId: "a", recordId: "r", amountCOP: 20000, receiptId: null, status: "rejected", createdAt: "", updatedAt: "" },
  ];
  assert.equal(buildStatistics(state, range, now).summary.balanceCOP, 25000);
});

test("estadísticas: vacío, precios cero y días sin actividad permanecen finitos", () => {
  const state = initialState(true);
  const empty = buildStatistics(state, range, now);
  assert.equal(empty.daily.length, 31);
  assert(empty.daily.every(d => d.scheduledCOP === 0 && d.performedCount === 0));
  assert.equal(empty.summary.averageCOP, 0);
  assert.deepEqual(empty.categories, []);
  state.records = [record("free", { lines: [line({ baseCOP: 0 })] })];
  const free = buildStatistics(state, range, now, "performed");
  assert.equal(free.categories[0].sharePercent, 0);
  assert.equal(free.summary.attentions, 1);
  assert.equal(free.summary.balanceCOP, 0);
});

test("estadísticas: presets de mes y últimos/próximos 30 días usan Colombia y soportan cambio de año", () => {
  const midnightUTC = DateTime.fromISO("2027-01-01T02:00:00Z").toMillis();
  assert.deepEqual(statisticsPresetRange("month", midnightUTC), range);
  assert.deepEqual(statisticsPresetRange("last30", midnightUTC), { from: "2026-12-02", to: "2026-12-31" });
  assert.deepEqual(statisticsPresetRange("next30", midnightUTC), { from: "2026-12-31", to: "2027-01-29" });
});

test("estadísticas: fechas inválidas, inversión y rangos excesivos se rechazan antes de agregar", () => {
  for (const invalid of [{ from: "", to: "2026-12-01" }, { from: "2026-02-30", to: "2026-03-01" },
    { from: "2026-12-02", to: "2026-12-01" }, { from: "2025-01-01", to: "2026-12-31" }]) {
    assert.equal(typeof validateStatisticsRange(invalid), "string");
    assert.throws(() => buildStatistics(initialState(), invalid, now));
  }
  assert.equal(validateStatisticsRange({ from: "2024-01-01", to: "2024-12-31" }), null);
  assert.equal(validateStatisticsRange(range), null);
});

test("estadísticas v2: Realizado aplica registros activos a todos los rankings y no mezcla futuras ni anuladas", () => {
  const state = initialState(true);
  state.appointments = [appointment("future", { lines: [line({ serviceId: "rubber", category: "Base rubber", baseCOP: 90000 })] })];
  state.records = [record("done", { lines: [line({ baseCOP: 40000, extraCOP: 5000, employeeId: "done-worker" })] }),
    record("annulled", { status: "annulled", lines: [line({ baseCOP: 999999 })] })];
  const report = buildStatistics(state, range, now, "performed");
  assert.equal(report.mode, "performed");
  assert.deepEqual(report.demand.service.map(row => row.id), ["semi-manos"]);
  assert.equal(report.demand.service[0].count, 1);
  assert.equal(report.revenue.category[0].valueCOP, 45000);
  assert.equal(report.categories[0].sharePercent, 100);
  assert.deepEqual(report.employees.map(row => row.id), ["done-worker"]);
  assert.equal(report.summary.scheduledCOP, 90000);
});

test("estadísticas v2: tres tarjetas conservan resumen al alternar modo; cobrado es dinero recibido de realizadas", () => {
  const state = initialState(true);
  state.appointments = [appointment("future")];
  state.records = [record("done", { appointmentId: "done-appointment", collectedCOP: 10000 }),
    record("annulled", { status: "annulled", collectedCOP: 50000 }), record("outside", { date: "2026-11-30", collectedCOP: 50000 })];
  state.payments = [
    { id: "paid", appointmentId: "done-appointment", recordId: "done", amountCOP: 15000, receiptId: null, status: "verified", createdAt: "2026-11-01", updatedAt: "" },
    { id: "pending", appointmentId: "done-appointment", recordId: "done", amountCOP: 15000, receiptId: null, status: "pending", createdAt: "", updatedAt: "" },
    { id: "rejected", appointmentId: "done-appointment", recordId: "done", amountCOP: 15000, receiptId: null, status: "rejected", createdAt: "", updatedAt: "" },
    { id: "future-deposit", appointmentId: "future", recordId: null, amountCOP: 20000, receiptId: null, status: "verified", createdAt: "2026-12-22", updatedAt: "" },
  ];
  const scheduled = buildStatistics(state, range, now, "scheduled"), performed = buildStatistics(state, range, now, "performed");
  assert.deepEqual(scheduled.summary, performed.summary);
  assert.equal(scheduled.summary.scheduledCOP, 50000);
  assert.equal(scheduled.summary.collectedCOP, 25000);
  assert.equal(scheduled.summary.balanceCOP, 25000);
  assert.equal(scheduled.summary.performedCOP, 50000);
});

test("estadísticas v2: excedente recibido no se recorta al valor final y una atención sin reserva conserva el cobro", () => {
  const state = initialState(true);
  state.records = [record("walkin", { collectedCOP: 70000 })];
  const report = buildStatistics(state, range, now, "performed");
  assert.equal(report.summary.collectedCOP, 70000);
  assert.equal(report.summary.performedCOP, 50000);
  assert.equal(report.summary.balanceCOP, 0);
});
