import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DateTime } from "luxon";
import { AdminCalendar } from "../src/components/admin-calendar";
import { initialState } from "../src/lib/catalog";
import { ZONE } from "../src/lib/model";
test("calendario conserva alertas de conflicto y etiqueta de empleada junto al color", () => {
  const state = initialState(true), day = DateTime.now().setZone(ZONE).startOf("day").set({ hour: 9 });
  state.appointments.push({ id: "synthetic-appointment", key: "synthetic-key", name: "Cliente sintética", phone: "+9991234567", start: day.toISO()!, end: day.plus({ hours: 1 }).toISO()!, status: "confirmed", lines: [{ id: "synthetic-line", serviceId: "tradicional-manos", category: "Tradicional", name: "Manos", baseCOP: 25000, durationMin: 60, employeeId: state.employees[0].id }], conflicts: ["Sin cupo disponible"], googleEventId: "synthetic-event", createdAt: day.toISO()!, updatedAt: day.toISO()! });
  const html = renderToStaticMarkup(createElement(AdminCalendar, { state, busy: false, onOpen: () => {}, onCreate: () => {} }));
  assert.match(html, /aria-label="Revisar conflicto"/); assert.match(html, /Cliente sintética/); assert.match(html, /Profesional 1/);
});

test("calendario compacto incluye las 19 y permite domingo futuro con opción de 24 horas", () => {
  const state = initialState(true);
  state.settings.weekly.forEach(d => { d.intervals = d.day === 7 ? [] : [{ start: "09:00", end: "19:00" }]; });
  const html = renderToStaticMarkup(createElement(AdminCalendar, { state, busy: false, onOpen: () => {}, onCreate: () => {} }));
  assert.match(html, /Mostrar 24 horas/);
  const sunday = DateTime.now().setZone(ZONE).startOf("week").plus({ days: 6 }).setLocale("es");
  const slot = html.match(new RegExp(`<button[^>]*aria-label="Registrar agendamiento ${sunday.toFormat("dd LLL")} 19:00"[^>]*>`))?.[0];
  assert(slot);
  if (sunday.set({ hour: 19 }).toMillis() > Date.now()) assert(!slot.includes("disabled"));
});
