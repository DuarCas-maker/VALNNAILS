import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";
import { initialState } from "../src/lib/catalog";
import { prepareAppointment } from "../src/lib/admin-appointment";
import {
  calendarSegments,
  layoutSegments,
  segmentsOnDay,
  suggestedAppointmentStart,
} from "../src/lib/calendar";
import { employeeColor } from "../src/lib/employee-color";
import { commandSchema } from "../src/lib/validation";
import { slotsForDate } from "../src/lib/domain";
const now = DateTime.fromISO("2026-12-21T08:00:00-05:00");
function fixture() {
  const state = initialState(true);
  state.settings.capacity = 2;
  state.settings.weekly.forEach((d) => {
    d.intervals = d.day === 7 ? [] : [{ start: "09:00", end: "19:00" }];
  });
  state.employees = [
    { id: "employee-a", name: "Empleada A", active: true },
    { id: "employee-b", name: "Empleada B", active: true },
  ];
  const command = {
    type: "appointment" as const,
    key: randomUUID(),
    name: "Cliente sintética",
    phone: "+9991234567",
    start: "2026-12-21T09:00:00-05:00",
    lines: [{ serviceId: "semi-manos", employeeId: null as string | null }],
    reason: "Alta de prueba",
  };
  return { state, command };
}
test("alta manual hoy omite anticipación pública pero respeta cupos y bloquea sus horarios", () => {
  const { state, command } = fixture();
  const item = prepareAppointment(state, command, randomUUID(), now);
  state.appointments.push(item);
  state.appointments.push(
    prepareAppointment(
      state,
      { ...command, key: randomUUID() },
      randomUUID(),
      now,
    ),
  );
  assert.throws(
    () =>
      prepareAppointment(
        state,
        { ...command, key: randomUUID() },
        randomUUID(),
        now,
      ),
    /cupo/,
  );
  assert(
    !slotsForDate(
      state,
      "2026-12-21",
      ["semi-manos"],
      now.minus({ days: 2 }),
    ).some(value => DateTime.fromISO(value).toMillis() === DateTime.fromISO(command.start).toMillis()),
  );
  assert.throws(
    () =>
      prepareAppointment(
        state,
        { ...command, start: "2026-12-21T07:00:00-05:00" },
        randomUUID(),
        now,
      ),
    /Servicios realizados/,
  );
  assert.doesNotThrow(
    () =>
      prepareAppointment(
        state,
        { ...command, start: "2026-12-27T09:00:00-05:00" },
        randomUUID(),
        now,
      ),
  );
  assert.doesNotThrow(
    () =>
      prepareAppointment(
        state,
        { ...command, start: "2026-12-21T18:30:00-05:00" },
        randomUUID(),
        now,
      ),
  );
});
test("edición conserva snapshots históricos y no se cruza consigo misma al reordenar", () => {
  const { state, command } = fixture();
  command.lines.push({
    serviceId: "tradicional-manos",
    employeeId: "employee-a",
  });
  command.lines[0].employeeId = "employee-a";
  const old = prepareAppointment(state, command, randomUUID(), now);
  state.appointments.push(old);
  state.services.find((s) => s.id === "semi-manos")!.baseCOP = 999999;
  const changed = prepareAppointment(
    state,
    {
      ...command,
      id: old.id,
      name: "Nombre corregido",
      lines: [...command.lines].reverse(),
    },
    randomUUID(),
    now,
  );
  assert.equal(changed.lines[1].baseCOP, old.lines[0].baseCOP);
  assert.equal(changed.googleEventId, old.googleEventId);
  old.status = "completed";
  assert.throws(
    () =>
      prepareAppointment(state, { ...command, id: old.id }, randomUUID(), now),
    /confirmadas/,
  );
});
test("empleada ocupada, inactiva, variantes repetidas y bloqueos rechazan altas sin mutar", () => {
  const { state, command } = fixture();
  command.lines[0].employeeId = "employee-a";
  state.appointments.push(
    prepareAppointment(state, command, randomUUID(), now),
  );
  const before = structuredClone(state);
  assert.throws(
    () =>
      prepareAppointment(
        state,
        { ...command, key: randomUUID() },
        randomUUID(),
        now,
      ),
    /empleada/,
  );
  assert.deepEqual(state, before);
  assert.doesNotThrow(() =>
    prepareAppointment(
      state,
      {
        ...command,
        lines: [{ serviceId: "semi-manos", employeeId: "employee-b" }],
      },
      randomUUID(),
      now,
    ),
  );
  assert.throws(
    () =>
      prepareAppointment(
        state,
        { ...command, lines: [...command.lines, ...command.lines] },
        randomUUID(),
        now,
      ),
    /repetir/,
  );
  state.employees[1].active = false;
  assert.throws(
    () =>
      prepareAppointment(
        state,
        {
          ...command,
          lines: [{ serviceId: "semi-manos", employeeId: "employee-b" }],
        },
        randomUUID(),
        now,
      ),
    /activa/,
  );
  state.busy.push({
    id: "busy",
    start: command.start,
    end: "2026-12-21T10:00:00-05:00",
  });
  assert.throws(
    () =>
      prepareAppointment(
        state,
        { ...command, lines: [{ serviceId: "semi-manos", employeeId: null }] },
        randomUUID(),
        now,
      ),
    /bloqueo/,
  );
});
test("calendario divide servicios secuenciales, días y columnas de concurrencia reales", () => {
  const { state, command } = fixture();
  command.lines.push({
    serviceId: "tradicional-manos",
    employeeId: "employee-b",
  });
  const item = prepareAppointment(state, command, randomUUID(), now),
    segments = calendarSegments([item]);
  assert.equal(segments.length, 2);
  assert.equal(segments[0].end, segments[1].start);
  assert.equal(segments[1].employeeId, "employee-b");
  const joined = layoutSegments([
    segments[0],
    { ...segments[0], id: "parallel" },
    segments[1],
  ]);
  assert.equal(joined[0].columns, 2);
  assert.equal(joined[1].columns, 2);
  assert.equal(joined[2].columns, 1);
  const overnight = {
    ...segments[0],
    start: DateTime.fromISO("2026-12-21T23:30:00-05:00").toMillis(),
    end: DateTime.fromISO("2026-12-22T00:30:00-05:00").toMillis(),
  };
  assert.equal(
    segmentsOnDay([overnight], "2026-12-22")[0].end -
      segmentsOnDay([overnight], "2026-12-22")[0].start,
    30 * 60000,
  );
});
test("color y comandos rechazan campos ajenos, HTML y valores inválidos", () => {
  assert.equal(
    employeeColor({ id: "a", name: "A", active: true, color: "#087f8c" }),
    "#087f8c",
  );
  assert.notEqual(
    employeeColor({
      id: "a",
      name: "A",
      active: true,
      color: "red; background: url(x)",
    }),
    "red; background: url(x)",
  );
  const base = {
    revision: 0,
    command: {
      type: "employee",
      name: "Empleada A",
      active: true,
      color: "invalid",
    },
  };
  assert.equal(commandSchema.safeParse(base).success, false);
  assert.equal(
    commandSchema.safeParse({
      ...base,
      command: { ...base.command, color: "#123456", role: "admin" },
    }).success,
    false,
  );
});
test("inicio sugerido respeta cierre, domingo y zona local", () => {
  const { state } = fixture();
  assert.equal(
    suggestedAppointmentStart(
      state.settings,
      DateTime.fromISO("2026-12-26T19:00:00-05:00"),
    ).toISO(),
    "2026-12-28T09:00:00.000-05:00",
  );
  assert.equal(suggestedAppointmentStart(state.settings, now).hour, 9);
  assert.equal(suggestedAppointmentStart(state.settings, DateTime.fromISO("2026-12-26T18:31:00-05:00")).toISO(), "2026-12-26T19:00:00.000-05:00");
});
