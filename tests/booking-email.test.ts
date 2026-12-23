import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";
import { bookingSchema, commandSchema } from "../src/lib/validation";
import { initialState } from "../src/lib/catalog";
import { prepareAppointment } from "../src/lib/admin-appointment";
import { encodeDatabase, decodeDatabase } from "../src/server/supabase-codec";
import { encodeTables, decodeTables } from "../src/server/sheets-codec";
import { calendarEventContent } from "../src/server/calendar-event";

const now = DateTime.fromISO("2026-12-23T08:00:00-05:00");
function input() {
  return { key: randomUUID(), name: "Clienta sintética", phone: "3000000000", email: "clienta@example.test",
    services: ["semi-manos"], start: "2026-12-26T10:00:00-05:00", consent: true };
}
function fixture() {
  const state = initialState(true), data = input();
  const item = prepareAppointment(state, { type: "appointment", key: data.key, name: data.name, phone: "+573000000000",
    start: data.start, lines: [{ serviceId: "semi-manos", employeeId: null }], reason: "Prueba sintética" }, randomUUID(), now);
  state.appointments.push({ ...item, email: data.email });
  return state;
}

test("correo público: requerido, formato y longitud; recorta espacios sin alterar mayúsculas", () => {
  const valid = input();
  assert.equal(bookingSchema.parse({ ...valid, email: "  Clienta+reserva@example.test  " }).email, "Clienta+reserva@example.test");
  const { email, ...missing } = valid;
  assert(email);
  assert.equal(bookingSchema.safeParse(missing).success, false);
  for (const email of [undefined, null, "", "   ", "clienta", "@example.test", "a@", "a@example", "a b@example.test",
    "a\n@example.test", "<script>@example.test", "a..b@example.test", "a".repeat(243) + "@example.test"])
    assert.equal(bookingSchema.safeParse({ ...valid, email }).success, false, String(email));
  assert.equal(bookingSchema.parse({ ...valid, email: "a".repeat(241) + "@example.test" }).email.length, 254);
});

test("correo: codecs conservan el dato y aceptan históricos sin columna", () => {
  const state = fixture();
  assert.equal(decodeDatabase(encodeDatabase(state)).appointments[0].email, state.appointments[0].email);
  assert.equal(decodeTables(encodeTables(state)).appointments[0].email, state.appointments[0].email);
  const oldDb = encodeDatabase(state);
  delete oldDb.appointments[0].email;
  assert.equal(decodeDatabase(oldDb).appointments[0].email, undefined);
  oldDb.appointments[0].email = null;
  assert.equal(decodeDatabase(oldDb).appointments[0].email, undefined);
  const oldTables = encodeTables(state), table = oldTables.find(t => t.title === "Citas")!;
  const index = table.rows[0].indexOf("email");
  table.rows.forEach(row => row.splice(index, 1));
  assert.equal(decodeTables(oldTables).appointments[0].email, undefined);
});

test("correo: editar la cita lo conserva; Calendar no incluye el dato", () => {
  const state = fixture(), item = state.appointments[0];
  const edited = prepareAppointment(state, { type: "appointment", id: item.id, key: item.key, name: "Nombre corregido",
    phone: item.phone, start: item.start, lines: [{ serviceId: "semi-manos", employeeId: null }], reason: "Corregir nombre" }, item.id, now);
  assert.equal(edited.email, item.email);
  const withoutEmail = { ...edited };
  delete withoutEmail.email;
  assert.deepEqual(calendarEventContent(edited), calendarEventContent(withoutEmail));
});

test("correo: administración permite crear y editar agendamientos sin correo", () => {
  const state = initialState(true), data = input();
  const command = { type: "appointment" as const, key: data.key, name: data.name, phone: "+573000000000",
    start: data.start, lines: [{ serviceId: "semi-manos", employeeId: null }], reason: "Alta interna sin correo" };
  assert.equal(commandSchema.safeParse({ revision: state.revision, command }).success, true);
  const item = prepareAppointment(state, command, randomUUID(), now);
  assert.equal(item.email, undefined);
  state.appointments.push(item);
  const edit = { ...command, id: item.id, name: "Nombre corregido", reason: "Edición interna sin correo" };
  assert.equal(commandSchema.safeParse({ revision: state.revision, command: edit }).success, true);
  assert.equal(prepareAppointment(state, edit, item.id, now).email, undefined);
  assert.equal(decodeDatabase(encodeDatabase(state)).appointments[0].email, undefined);
});

test("correo: registros internos con o sin reserva permiten crear y corregir sin correo", () => {
  for (const appointmentId of [null, randomUUID()]) {
    const record = { appointmentId, name: "Clienta sintética", phone: "+573000000000", date: "2026-12-23",
      lines: [{ serviceId: "semi-manos", employeeId: null, extraCOP: 0 }], collectedCOP: 0, reason: "Atención interna sin correo" };
    for (const data of [record, { ...record, id: randomUUID(), reason: "Corregir atención sin correo" }])
      assert.equal(commandSchema.safeParse({ revision: 0, command: { type: "record", record: data } }).success, true);
  }
});
