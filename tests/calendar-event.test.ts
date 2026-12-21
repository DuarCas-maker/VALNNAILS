import { test } from "node:test";
import assert from "node:assert/strict";
import type { Appointment, GoogleEvent } from "../src/lib/model";
import { calendarEventContent } from "../src/server/calendar-event";
import { googleStatus, upsertGoogleEvent, type GoogleEventDependencies } from "../src/server/google";

function appointment(): Appointment {
  return {
    id: "synthetic-booking",
    key: "synthetic-key",
    name: "Clienta de prueba",
    phone: "+9991234567",
    start: "2026-12-23T09:00:00-05:00",
    end: "2026-12-23T12:30:00-05:00",
    status: "confirmed",
    lines: [
      { id: "synthetic-line-1", serviceId: "polygel-bano", category: "Polygel", name: "Baño o mantenimiento", baseCOP: 100000, durationMin: 150, employeeId: null },
      { id: "synthetic-line-2", serviceId: "pestanas", category: "Ondulado de pestañas", name: "Ondulado de pestañas", baseCOP: 50000, durationMin: 60, employeeId: null },
    ],
    conflicts: [],
    googleEventId: "a".repeat(32),
    createdAt: "2026-12-21T20:00:00Z",
    updatedAt: "2026-12-21T20:00:00Z",
  };
}

const expectedDescription = [
  "Servicios:",
  "- Polygel · Baño o mantenimiento — Valor base: $\u00a0100.000",
  "- Ondulado de pestañas — Valor base: $\u00a050.000",
  "",
  "Valor base total: $\u00a0150.000 COP",
].join("\n");

function existingEvent(value: Appointment): GoogleEvent {
  return {
    id: value.googleEventId,
    ...calendarEventContent(value),
    start: { dateTime: value.start },
    end: { dateTime: value.end },
    extendedProperties: { private: { agendaBookingId: value.id } },
  };
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";
interface Call { url: string; method: Method; data?: unknown }
function fixture(handle: (call: Call) => unknown | Promise<unknown>) {
  const calls: Call[] = [];
  const dependencies: GoogleEventDependencies = {
    readResources: async () => ({ calendarId: "synthetic-calendar", spreadsheetId: "", folderId: "" }),
    request: async <T>(url: string, method: Method = "GET", data?: unknown): Promise<T> => {
      const call = { url, method, data: structuredClone(data) };
      calls.push(call);
      return await handle(call) as T;
    },
  };
  return { calls, dependencies };
}

test("Calendar: título con nombre y teléfono; servicios y bases solo en descripción", () => {
  assert.deepEqual(calendarEventContent(appointment()), {
    summary: "Clienta de prueba - +9991234567",
    description: expectedDescription,
  });
});

test("Calendar: usa bases históricas de la reserva, incluyendo cero", () => {
  const value = appointment();
  value.lines[0].baseCOP = 12345;
  value.lines[1].baseCOP = 0;
  const { description } = calendarEventContent(value);
  assert.equal(description, [
    "Servicios:",
    "- Polygel · Baño o mantenimiento — Valor base: $\u00a012.345",
    "- Ondulado de pestañas — Valor base: $\u00a00",
    "",
    "Valor base total: $\u00a012.345 COP",
  ].join("\n"));
});

test("Calendar: actualiza solo la descripción y el reintento no vuelve a escribir", async () => {
  const value = appointment();
  let remote: GoogleEvent = { ...existingEvent(value), description: "Descripción anterior" };
  const { calls, dependencies } = fixture(call => {
    if (call.method === "GET") return structuredClone(remote);
    assert.equal(call.method, "PATCH");
    remote = { ...remote, ...call.data as GoogleEvent };
    return structuredClone(remote);
  });
  await upsertGoogleEvent(value, dependencies);
  await upsertGoogleEvent(value, dependencies);
  assert.deepEqual(calls.map(call => call.method), ["GET", "PATCH", "GET"]);
  assert.equal(remote.description, expectedDescription);
  assert.equal(remote.id, value.googleEventId);
  assert.equal(remote.start?.dateTime, value.start);
  assert.equal(remote.end?.dateTime, value.end);
  assert.equal(remote.extendedProperties?.private?.agendaBookingId, value.id);
  assert(calls.every(call => call.url.endsWith("/events/" + value.googleEventId)));
});

test("Calendar: crea una vez con el ID de la reserva y el contrato de texto solicitado", async () => {
  const value = appointment();
  let remote: GoogleEvent | undefined;
  const { calls, dependencies } = fixture(call => {
    if (call.method === "GET") {
      if (!remote) throw { response: { status: 404 } };
      return structuredClone(remote);
    }
    assert.equal(call.method, "POST");
    remote = call.data as GoogleEvent;
    return structuredClone(remote);
  });
  await upsertGoogleEvent(value, dependencies);
  await upsertGoogleEvent(value, dependencies);
  assert.deepEqual(calls.map(call => call.method), ["GET", "POST", "GET"]);
  assert.deepEqual(calls[1].data, {
    id: value.googleEventId,
    summary: "Clienta de prueba - +9991234567",
    description: expectedDescription,
    start: { dateTime: value.start, timeZone: "America/Bogota" },
    end: { dateTime: value.end, timeZone: "America/Bogota" },
    transparency: "opaque",
    extendedProperties: { private: { agendaBookingId: value.id } },
  });
});

test("Calendar: un evento cancelado no se actualiza ni se recrea", async () => {
  const value = appointment();
  const { calls, dependencies } = fixture(() => ({ ...existingEvent(value), status: "cancelled" }));
  await assert.rejects(upsertGoogleEvent(value, dependencies), (error: unknown) => (error as { code?: string }).code === "GOOGLE_CANCELLED");
  assert.deepEqual(calls.map(call => call.method), ["GET"]);
});

test("Calendar: un rechazo de permisos no provoca una creación alternativa", async () => {
  const { calls, dependencies } = fixture(() => { throw { response: { status: 403 } }; });
  await assert.rejects(upsertGoogleEvent(appointment(), dependencies), error => googleStatus(error) === 403);
  assert.deepEqual(calls.map(call => call.method), ["GET"]);
});

test("Calendar: un conflicto 409 con otra reserva se rechaza", async () => {
  const value = appointment();
  let reads = 0;
  const { calls, dependencies } = fixture(call => {
    if (call.method === "POST") throw { response: { status: 409 } };
    if (++reads === 1) throw { response: { status: 404 } };
    return { ...existingEvent(value), extendedProperties: { private: { agendaBookingId: "another-synthetic-booking" } } };
  });
  await assert.rejects(upsertGoogleEvent(value, dependencies), /EVENT_ID_CONFLICT/);
  assert.deepEqual(calls.map(call => call.method), ["GET", "POST", "GET"]);
});

test("Calendar: un conflicto 409 de la misma reserva conserva el evento existente", async () => {
  const value = appointment();
  let reads = 0;
  const { calls, dependencies } = fixture(call => {
    if (call.method === "POST") throw { response: { status: 409 } };
    if (++reads === 1) throw { response: { status: 404 } };
    return existingEvent(value);
  });
  await upsertGoogleEvent(value, dependencies);
  assert.deepEqual(calls.map(call => call.method), ["GET", "POST", "GET"]);
});

test("Calendar: sin calendario configurado no se contacta al proveedor", async () => {
  const { calls, dependencies } = fixture(() => { throw new Error("Unexpected transport call"); });
  dependencies.readResources = async () => null;
  await assert.rejects(upsertGoogleEvent(appointment(), dependencies), (error: unknown) => (error as { code?: string }).code === "NOT_CONNECTED");
  assert.equal(calls.length, 0);
});
