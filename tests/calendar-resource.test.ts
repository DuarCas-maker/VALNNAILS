import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareCalendarResource, type CalendarResourcePort } from "../src/server/calendar-resource";
import type { Resources } from "../src/server/google";

function fixture(create: CalendarResourcePort["create"]) {
  let saved: Resources | null = null;
  const port: CalendarResourcePort = {
    read: async () => structuredClone(saved),
    save: async (resources) => { saved = structuredClone(resources); },
    create,
    status: (error) => (error as { status?: number }).status,
  };
  return { port, read: () => structuredClone(saved) };
}

test("preparar conserva el ID y no vuelve a crear un calendario confirmado", async () => {
  let calls = 0;
  const { port, read } = fixture(async (name) => {
    calls++;
    assert.equal(name, "VALNNAILS");
    assert.equal(read()?.calendarSetupPending, true);
    return { id: "synthetic-calendar" };
  });
  const first = await prepareCalendarResource(port, "VALNNAILS");
  const second = await prepareCalendarResource(port, "VALNNAILS");
  assert.equal(first.calendarId, "synthetic-calendar");
  assert.equal(second.calendarId, first.calendarId);
  assert.equal(read()?.calendarSetupPending, false);
  assert.equal(calls, 1);
  assert.equal(read()?.spreadsheetId, "");
  assert.equal(read()?.folderId, "");
});

test("un resultado incierto bloquea otro alta para evitar duplicados", async () => {
  for (const failure of [new Error("timeout"), { status: 503 }, { status: 408 }]) {
    let calls = 0;
    const { port, read } = fixture(async () => { calls++; throw failure; });
    await assert.rejects(prepareCalendarResource(port, "VALNNAILS"));
    assert.equal(read()?.calendarSetupPending, true);
    await assert.rejects(prepareCalendarResource(port, "VALNNAILS"), /sin confirmar/);
    assert.equal(calls, 1);
  }
});

test("un rechazo definitivo permite preparar otra vez tras corregir permisos", async () => {
  let calls = 0;
  const { port, read } = fixture(async () => {
    if (++calls === 1) throw { status: 403 };
    return { id: "synthetic-calendar" };
  });
  await assert.rejects(prepareCalendarResource(port, "VALNNAILS"));
  assert.equal(read()?.calendarSetupPending, false);
  await prepareCalendarResource(port, "VALNNAILS");
  assert.equal(calls, 2);
});

test("una respuesta sin ID conserva la marca de creación incierta", async () => {
  const { port, read } = fixture(async () => ({ id: "" }));
  await assert.rejects(prepareCalendarResource(port, "VALNNAILS"), /no confirmó/);
  assert.equal(read()?.calendarSetupPending, true);
});
