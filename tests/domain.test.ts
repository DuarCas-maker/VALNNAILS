import { test } from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";
import { randomUUID } from "node:crypto";
import { initialState } from "../src/lib/catalog";
import {
  selectServices,
  totalDuration,
  totalBase,
  slotProblems,
  slotsForDate,
  snapshot,
  recordTotals,
  refreshConflicts,
} from "../src/lib/domain";
import { bookingSchema, settingsSchema } from "../src/lib/validation";
import type { Appointment, ServiceRecord } from "../src/lib/model";
const now = DateTime.fromISO("2026-12-21T08:00:00-05:00");
const start = "2026-12-22T09:00:00-05:00";
function appointment(id: string, at = start): Appointment {
  const lines = snapshot(
    selectServices(initialState(true), ["tradicional-manos"]),
  );
  return {
    id,
    key: randomUUID(),
    name: "Cliente de prueba",
    phone: "+5700000000",
    start: at,
    end: DateTime.fromISO(at).plus({ hours: 1 }).toISO()!,
    status: "confirmed",
    lines,
    conflicts: [],
    googleEventId: id,
    createdAt: start,
    updatedAt: start,
  };
}
test("catálogo: precios y tiempos confirmados", () => {
  const s = initialState(true);
  assert.equal(s.services.length, 20);
  assert.equal(totalDuration(selectServices(s, ["semi-ambos"])), 180);
  assert.equal(totalDuration(selectServices(s, ["tradicional-ambos"])), 120);
  assert.equal(
    totalBase(selectServices(s, ["depilacion-cejas", "depilacion-bigote"])),
    20000,
  );
  assert.equal(
    totalDuration(selectServices(s, ["depilacion-cejas", "depilacion-bigote"])),
    15,
  );
});
test("variantes únicas y zonas múltiples", () => {
  const s = initialState(true);
  assert.throws(() => selectServices(s, ["semi-manos", "semi-pies"]));
  assert.throws(() => selectServices(s, ["rubber", "rubber"]));
  assert.throws(() => selectServices(s, ["no-existe"]));
  assert.equal(
    selectServices(s, ["depilacion-cejas", "depilacion-axilas", "rubber"])
      .length,
    3,
  );
});
test("anticipación 24 h, horizonte 7 días e intervalo 30 min", () => {
  const s = initialState(true);
  assert(
    slotProblems(s, "2026-12-21T16:00:00-05:00", 60, now).some((p) =>
      p.includes("anticipación"),
    ),
  );
  assert(
    slotProblems(s, "2026-12-29T09:00:00-05:00", 60, now).some((p) =>
      p.includes("periodo"),
    ),
  );
  assert(
    slotProblems(s, "2026-12-22T09:15:00-05:00", 60, now).some((p) =>
      p.includes("inicio"),
    ),
  );
  assert.deepEqual(slotProblems(s, start, 60, now), []);
});
test("capacidad se cuenta durante toda la cita; margen incluido", () => {
  const s = initialState(true);
  s.settings.capacity = 1;
  s.appointments = [appointment("a")];
  assert(
    slotProblems(s, "2026-12-22T10:00:00-05:00", 60, now).includes(
      "Sin cupo disponible",
    ),
  );
  assert.deepEqual(slotProblems(s, "2026-12-22T10:30:00-05:00", 60, now), []);
  s.settings.capacity = 2;
  assert.deepEqual(slotProblems(s, start, 60, now), []);
  s.appointments.push(appointment("b", "2026-12-22T09:30:00-05:00"));
  assert(slotProblems(s, start, 60, now).includes("Sin cupo disponible"));
});
test("la capacidad máxima usa pico real, no suma citas que no coinciden", () => {
  const s = initialState(true);
  s.settings.capacity = 2;
  s.settings.bufferMin = 0;
  s.appointments = [
    appointment("a"),
    appointment("b", "2026-12-22T10:00:00-05:00"),
  ];
  assert.deepEqual(slotProblems(s, start, 120, now), []);
});
test("bloqueos manuales ocupan todos los cupos y no se confunden con reservas", () => {
  const s = initialState(true);
  s.settings.capacity = 9;
  s.busy = [{ id: "bloqueo", start, end: "2026-12-22T12:00:00-05:00" }];
  assert(slotProblems(s, start, 60, now).some((p) => p.includes("bloqueo")));
  s.busy = [];
  s.settings.blocks = [
    {
      id: "pausa",
      date: "2026-12-22",
      start: "10:00",
      end: "11:00",
      label: "Prueba",
    },
  ];
  assert(slotProblems(s, start, 60, now).some((p) => p.includes("bloqueo")));
});
test("franjas públicas limitan el inicio y permiten continuar durante pausas", () => {
  const s = initialState(true);
  const slots = slotsForDate(s, "2026-12-22", ["polygel-bano"], now);
  assert(slots.some((v) => v.includes("09:00")));
  assert(slots.some((v) => v.includes("18:00")));
  assert(!slots.some((v) => v.includes("18:30")));
  assert(slots.some((v) => v.includes("15:00")));
  s.settings.weekly[1].intervals = [
    { start: "09:00", end: "12:00" },
    { start: "13:00", end: "18:00" },
  ];
  assert.deepEqual(slotProblems(s, "2026-12-22T11:00:00-05:00", 60, now), []);
  assert(slotProblems(s, "2026-12-22T12:30:00-05:00", 15, now).some((p) => p.includes("horario")));
});
test("abonos pendientes no reducen saldo; extras sin límite del rango", () => {
  const s = initialState(true);
  const r: ServiceRecord = {
    id: "registro",
    appointmentId: "cita",
    name: "Prueba",
    phone: "+5700000000",
    date: "2026-12-22",
    lines: snapshot(selectServices(s, ["semi-manos"])).map((l) => ({
      ...l,
      extraCOP: 50000,
    })),
    collectedCOP: 10000,
    status: "active",
    createdAt: start,
    updatedAt: start,
  };
  s.payments = [
    {
      id: "abono",
      appointmentId: "cita",
      recordId: null,
      amountCOP: 20000,
      receiptId: null,
      status: "pending",
      createdAt: start,
      updatedAt: start,
    },
  ];
  assert.equal(recordTotals(s, r).balance, 90000);
  s.payments[0].status = "verified";
  assert.equal(recordTotals(s, r).balance, 70000);
  assert.equal(recordTotals(s, r).total, 100000);
});
test("cambio Google conserva cita y señala duración insuficiente", () => {
  const s = initialState(true);
  const a = appointment("g");
  a.end = DateTime.fromISO(a.start).plus({ minutes: 15 }).toISO()!;
  s.appointments = [a];
  refreshConflicts(s);
  assert(a.conflicts.some((p) => p.includes("Duración")));
  assert.equal(a.end, "2026-12-22T09:15:00.000-05:00");
});
test("producción inicia cerrada y entradas peligrosas se rechazan", () => {
  const state = initialState();
  assert.equal(state.settings.enabled, false);
  assert.equal(state.settings.capacity, 0);
  assert.equal(
    settingsSchema.safeParse({ ...state.settings, enabled: true }).success,
    false,
  );
  assert.equal(
    bookingSchema.safeParse({
      key: randomUUID(),
      name: "Prueba",
      phone: "+573001111111",
      email: "clienta@example.test",
      services: ["rubber"],
      start,
      depositCOP: -1,
      consent: true,
    }).success,
    false,
  );
  assert.equal(
    bookingSchema.safeParse({
      key: randomUUID(),
      name: "Prueba",
      phone: "+573001111111",
      email: "clienta@example.test",
      services: ["rubber"],
      start,
      depositCOP: 0,
      consent: true,
      admin: true,
    }).success,
    false,
  );
});
