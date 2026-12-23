import { test } from "node:test";
import assert from "node:assert/strict";
import { appointmentTiming, nextAgendaUpdate, selectAgendaAppointments } from "../src/lib/agenda";
import { appointmentBase } from "../src/lib/finance";
import type { Appointment } from "../src/lib/model";

const now = Date.parse("2026-12-23T10:00:00-05:00");
const filters = { status: "upcoming", date: "", search: "" };
function appointment(id: string, start: string, end: string, status: Appointment["status"] = "confirmed"): Appointment {
  return { id, key: id, name: "Cliente " + id, phone: "+573000000000", start, end, status,
    lines: [{ id: id + "-line", serviceId: "remiendos", category: "Remiendos", name: "5 uñas", baseCOP: 50000, durationMin: 50, quantity: 5, employeeId: null }],
    conflicts: [], googleEventId: id, createdAt: start, updatedAt: start };
}
const ids = (items: Appointment[]) => items.map(a => a.id);

test("agenda: en curso, próximas ascendentes y pasadas descendentes sin mutar los datos", () => {
  const items = [
    appointment("antigua", "2026-12-22T09:00:00-05:00", "2026-12-22T10:00:00-05:00"),
    appointment("lejana", "2026-12-24T09:00:00-05:00", "2026-12-24T10:00:00-05:00"),
    appointment("reciente", "2026-12-23T08:00:00-05:00", "2026-12-23T09:00:00-05:00"),
    appointment("proxima", "2026-12-23T10:30:00-05:00", "2026-12-23T11:30:00-05:00"),
    appointment("curso", "2026-12-23T09:30:00-05:00", "2026-12-23T10:30:00-05:00"),
    appointment("cancelada", "2026-12-23T09:00:00-05:00", "2026-12-23T11:00:00-05:00", "cancelled"),
  ];
  const before = structuredClone(items);
  assert.deepEqual(ids(selectAgendaAppointments(items, filters, now)), ["curso", "proxima", "lejana", "reciente", "antigua"]);
  assert.deepEqual(items, before);
});

test("agenda: límites exactos de inicio/fin, cruce de medianoche y offsets equivalentes", () => {
  const item = appointment("limite", "2026-12-23T15:00:00Z", "2026-12-23T16:00:00Z");
  assert.equal(appointmentTiming(item, now - 1), "Próxima");
  assert.equal(appointmentTiming(item, now), "En curso");
  assert.equal(appointmentTiming(item, now + 3600000 - 1), "En curso");
  assert.equal(appointmentTiming(item, now + 3600000), "Pasada");
  const overnight = appointment("noche", "2026-12-22T23:00:00-05:00", "2026-12-23T01:00:00-05:00");
  assert.equal(appointmentTiming(overnight, Date.parse("2026-12-23T00:30:00-05:00")), "En curso");
  const later = appointment("despues", "2026-12-23T16:00:00Z", "2026-12-23T17:00:00Z");
  const earlier = appointment("antes", "2026-12-23T10:30:00-05:00", "2026-12-23T11:30:00-05:00");
  assert.deepEqual(ids(selectAgendaAppointments([later, earlier], filters, now)), ["antes", "despues"]);
});

test("agenda: búsqueda, fecha Colombia, estados y lista vacía conservan su comportamiento", () => {
  const early = appointment("temprana", "2026-12-24T01:00:00Z", "2026-12-24T02:00:00Z");
  const late = appointment("tardia", "2026-12-24T02:00:00Z", "2026-12-24T03:00:00Z", "completed");
  assert.deepEqual(ids(selectAgendaAppointments([late, early], { ...filters, date: "2026-12-23", search: "REMienDos" }, now)), ["temprana"]);
  assert.deepEqual(selectAgendaAppointments([early], { ...filters, date: "2026-12-24" }, now), []);
  assert.deepEqual(ids(selectAgendaAppointments([late, early], { ...filters, status: "all" }, now)), ["temprana", "tardia"]);
  assert.deepEqual(ids(selectAgendaAppointments([late, early], { ...filters, status: "completed" }, now)), ["tardia"]);
  assert.deepEqual(selectAgendaAppointments([], filters, now), []);
});

test("agenda: el próximo cambio temporal permite reclasificar sin recargar", () => {
  const item = appointment("reloj", "2026-12-23T09:00:00-05:00", "2026-12-23T10:00:15-05:00");
  assert.equal(nextAgendaUpdate([item], now), now + 15000);
  assert.equal(appointmentTiming(item, now), "En curso");
  assert.equal(appointmentTiming(item, nextAgendaUpdate([item], now)), "Pasada");
  assert.equal(nextAgendaUpdate([], now), now + 60000);
});

test("total base: snapshots históricos, cantidad ya incluida y cero", () => {
  const item = appointment("base", "2026-12-23T10:00:00-05:00", "2026-12-23T11:00:00-05:00");
  item.lines.push({ ...item.lines[0], id: "polygel-line", serviceId: "polygel-montura", category: "Polygel", name: "Montura", baseCOP: 120000, quantity: undefined });
  assert.equal(appointmentBase(item), 170000);
  item.lines.forEach(line => { line.baseCOP = 0; });
  assert.equal(appointmentBase(item), 0);
  assert.equal(appointmentBase({ lines: [] }), 0);
});

test("agenda: filtro de confirmar pago muestra solo confirmadas iniciadas y al quitarlo restaura la lista", () => {
  const items = [
    appointment("pasada", "2026-12-22T09:00:00-05:00", "2026-12-22T10:00:00-05:00"),
    appointment("futura", "2026-12-23T11:00:00-05:00", "2026-12-23T12:00:00-05:00"),
    appointment("curso", "2026-12-23T09:30:00-05:00", "2026-12-23T11:00:00-05:00"),
    appointment("inicio", "2026-12-23T10:00:00-05:00", "2026-12-23T11:30:00-05:00"),
    appointment("cancelada", "2026-12-23T09:00:00-05:00", "2026-12-23T11:00:00-05:00", "cancelled"),
    appointment("atendida", "2026-12-23T09:00:00-05:00", "2026-12-23T11:00:00-05:00", "completed"),
  ];
  const before = structuredClone(items);
  const normal = ids(selectAgendaAppointments(items, filters, now));
  assert.deepEqual(ids(selectAgendaAppointments(items, { ...filters, checkoutOnly: true }, now)), ["curso", "inicio", "pasada"]);
  assert.deepEqual(ids(selectAgendaAppointments(items, { ...filters, checkoutOnly: false }, now)), normal);
  assert.deepEqual(ids(selectAgendaAppointments(items, { ...filters, status: "all", checkoutOnly: true }, now)), ["pasada", "curso", "inicio"]);
  assert.deepEqual(items, before);
});

test("agenda: filtro de pago conserva búsqueda y fecha y cambia en el instante exacto de inicio", () => {
  const item = appointment("inicio", "2026-12-23T10:00:00-05:00", "2026-12-23T12:00:00-05:00");
  const active = { ...filters, checkoutOnly: true, date: "2026-12-23", search: "REMIENDOS" };
  assert.deepEqual(selectAgendaAppointments([item], active, now - 1), []);
  assert.deepEqual(ids(selectAgendaAppointments([item], active, now)), ["inicio"]);
  assert.deepEqual(ids(selectAgendaAppointments([item], active, now + 7200000)), ["inicio"]);
  assert.deepEqual(selectAgendaAppointments([item], { ...active, date: "2026-12-24" }, now), []);
  assert.deepEqual(selectAgendaAppointments([item], { ...active, search: "sin coincidencia" }, now), []);
});
