import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DateTime } from "luxon";
import { AdminStatistics } from "../src/components/admin-statistics";
import { initialState } from "../src/lib/catalog";
import { buildStatistics, statisticsPresetRange } from "../src/lib/statistics";
import { money } from "../src/lib/format";
import { statisticsPreviewState } from "./fixtures/statistics-preview";

const now = DateTime.fromISO("2026-12-23T10:00:00-05:00").toMillis();
test("estadísticas UI: seis gráficas con datos accesibles y tarjetas coherentes sin nombres/contactos de clientas", () => {
  const state = statisticsPreviewState(now);
  const report = buildStatistics(state, statisticsPresetRange("month", now), now);
  const html = renderToStaticMarkup(createElement(AdminStatistics, { state, now }));
  assert.equal((html.match(/class="admin-panel statistics-panel"/g) || []).length, 6);
  assert.equal((html.match(/class="statistics-data"/g) || []).length, 6);
  assert.match(html, /Agrupar rankings/);
  assert.match(html, /Por variante/);
  assert.match(html, /Sin asignar/);
  assert.match(html, /Profesional histórica \(inactiva\)/);
  assert(html.includes(money(report.summary.performedCOP)));
  assert(html.includes(money(report.summary.balanceCOP)));
  assert(!html.includes("Clienta ficticia"));
  assert(!html.includes("+5700000000"));
});

test("estadísticas UI: sin datos conserva filtros, resúmenes cero y estados vacíos útiles", () => {
  const html = renderToStaticMarkup(createElement(AdminStatistics, { state: initialState(true), now }));
  assert.equal((html.match(/class="statistics-empty"/g) || []).length, 6);
  assert.match(html, /No hay citas futuras/);
  assert.match(html, /Últimos 30 días/);
  assert.match(html, /Próximos 30 días/);
  assert.match(html, /Personalizado/);
  assert(!html.includes("NaN"));
  assert(!html.includes("Infinity"));
});
