import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";
import { initialState } from "../src/lib/catalog";
import { prepareAppointment } from "../src/lib/admin-appointment";
import { refreshConflicts, slotProblems, slotsForDate } from "../src/lib/domain";
import { bookingSchema } from "../src/lib/validation";
import type { Appointment } from "../src/lib/model";

const now = DateTime.fromISO("2026-12-22T08:00:00-05:00");
const lastStart = "2026-12-23T19:00:00-05:00";
const services = ["polygel-montura", "semi-manos", "rubber", "depilacion-piernas"];
function fixture() {
  const state = initialState(true);
  state.settings.weekly.forEach((d) => {
    d.intervals = d.day === 7 ? [] : [{ start: "09:00", end: "19:00" }];
  });
  return state;
}
function command(start = lastStart) {
  return {
    type: "appointment" as const,
    key: randomUUID(),
    name: "Cliente sintética",
    phone: "+9991234567",
    start,
    lines: [{ serviceId: "tradicional-manos", employeeId: null as string | null }],
    reason: "Excepción de prueba",
  };
}
function occupied(id: string, start: string, end: string): Appointment {
  return { id, key: randomUUID(), name: "Cliente sintética", phone: "+9991234567",
    start, end, status: "confirmed", lines: [], conflicts: [], googleEventId: id,
    createdAt: now.toISO()!, updatedAt: now.toISO()! };
}

test("último inicio público inclusivo a las 19 permite seis horas y zona Colombia", () => {
  const state = fixture();
  assert.deepEqual(slotProblems(state, lastStart, 360, now), []);
  const slots = slotsForDate(state, "2026-12-23", services, now);
  assert.equal(DateTime.fromISO(slots.at(-1)!).toFormat("HH:mm"), "19:00");
  assert.deepEqual(slotProblems(state, "2026-12-24T00:00:00Z", 360, now), []);
  for (const start of ["2026-12-23T19:30:00-05:00", "2026-12-23T08:30:00-05:00", "2026-12-27T19:00:00-05:00"])
    assert(slotProblems(state, start, 15, now).some((p) => p.includes("horario")));
  assert(slotProblems(state, "2026-12-23T19:10:00-05:00", 15, now).some((p) => p.includes("inicio")));
  assert.equal(bookingSchema.safeParse({ key: randomUUID(), name: "Prueba", phone: "+9991234567", email: "clienta@example.test", services, start: lastStart, consent: true, publicPolicy: false }).success, false);
});

test("franjas limitan solo inicio, incluidos extremos, y bloqueos explícitos sí protegen pausas", () => {
  const state = fixture();
  state.settings.weekly[2].intervals = [{ start: "14:00", end: "19:00" }, { start: "09:00", end: "13:00" }];
  for (const time of ["12:30", "13:00", "14:00", "19:00"])
    assert.deepEqual(slotProblems(state, `2026-12-23T${time}:00-05:00`, 360, now), []);
  assert(slotProblems(state, "2026-12-23T13:30:00-05:00", 15, now).some((p) => p.includes("horario")));
  state.settings.blocks.push({ id: "pause", date: "2026-12-23", start: "13:15", end: "13:45", label: "Pausa explícita" });
  assert(slotProblems(state, "2026-12-23T12:30:00-05:00", 60, now).some((p) => p.includes("bloqueo")));
});

test("capacidad y margen protegen la duración completa después de medianoche", () => {
  const state = fixture();
  state.appointments = [
    occupied("a", "2026-12-23T23:30:00-05:00", "2026-12-24T00:30:00-05:00"),
    occupied("b", "2026-12-24T00:00:00-05:00", "2026-12-24T00:30:00-05:00"),
  ];
  assert(slotProblems(state, lastStart, 360, now).includes("Sin cupo disponible"));
  assert(slotProblems(state, "2026-12-24T00:44:00-05:00", 15, now, undefined, false).includes("Sin cupo disponible"));
  assert.deepEqual(slotProblems(state, "2026-12-24T00:45:00-05:00", 15, now, undefined, false), []);
});

test("bloqueos manuales y Google se respetan durante duración y margen al día siguiente", () => {
  const state = fixture();
  state.settings.blocks.push({ id: "overnight", date: "2026-12-24", start: "01:05", end: "01:10", label: "Margen" });
  assert(slotProblems(state, lastStart, 360, now).some((p) => p.includes("bloqueo")));
  state.settings.blocks = [];
  state.busy.push({ id: "google", start: "2026-12-24T00:30:00-05:00", end: "2026-12-24T01:00:00-05:00" });
  assert(slotProblems(state, lastStart, 360, now).some((p) => p.includes("bloqueo")));
  assert.throws(() => prepareAppointment(state, command("2026-12-24T00:45:00-05:00"), randomUUID(), now), /bloqueo/);
});

test("admin crea y edita a cualquier minuto en domingo cerrado, sin falsos conflictos al sincronizar", () => {
  const state = fixture();
  const input = command("2026-12-27T23:10:00-05:00");
  const item = prepareAppointment(state, input, randomUUID(), now);
  state.appointments.push(item);
  refreshConflicts(state);
  assert.deepEqual(item.conflicts, []);
  const changed = prepareAppointment(state, { ...input, id: item.id, start: "2026-12-28T00:10:00-05:00" }, randomUUID(), now);
  assert.equal(changed.id, item.id);
  assert.equal(changed.googleEventId, item.googleEventId);
  assert.deepEqual(changed.lines, item.lines);
  for (const start of ["2026-12-27T23:10:01-05:00", "2026-12-27T23:10:00.001-05:00", "invalid"])
    assert.throws(() => prepareAppointment(state, { ...input, start }, randomUUID(), now));
  assert.throws(() => prepareAppointment(state, command("2026-12-22T07:59:00-05:00"), randomUUID(), now), /Servicios realizados/);
});

test("excepción admin conserva cupos y cruces de empleadas fuera del horario", () => {
  const state = fixture();
  const input = command("2026-12-27T20:45:00-05:00");
  input.lines[0].employeeId = state.employees[0].id;
  const item = prepareAppointment(state, input, randomUUID(), now);
  state.appointments.push(item);
  assert.throws(() => prepareAppointment(state, { ...input, key: randomUUID() }, randomUUID(), now), /empleada/);
  input.lines[0].employeeId = state.employees[1].id;
  state.appointments.push(prepareAppointment(state, input, randomUUID(), now));
  assert.throws(() => prepareAppointment(state, { ...input, key: randomUUID() }, randomUUID(), now), /cupo/);
});
