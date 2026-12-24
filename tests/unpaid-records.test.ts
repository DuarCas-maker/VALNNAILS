import { test } from "node:test";
import assert from "node:assert/strict";
import { recordTotals, selectServiceRecords } from "../src/lib/finance";
import { emailPreviewState } from "./fixtures/email-preview";

test("pendientes de pago: todas las fechas, parciales y abonos verificados; excluye anuladas, pagadas y excedentes", () => {
  const state = emailPreviewState(), base = state.records[0];
  state.records = [
    { ...structuredClone(base), id: "antigua", date: "2025-01-02", collectedCOP: 0 },
    { ...structuredClone(base), id: "parcial", appointmentId: "linked", collectedCOP: 10000 },
    { ...structuredClone(base), id: "pagada", collectedCOP: 50000 },
    { ...structuredClone(base), id: "excedente", collectedCOP: 60000 },
    { ...structuredClone(base), id: "anulada", status: "annulled" as const, collectedCOP: 0 },
    { ...structuredClone(base), id: "gratis", collectedCOP: 0, lines: [{ ...base.lines[0], baseCOP: 0, extraCOP: 0 }] },
  ];
  const payment = state.payments[0];
  state.payments = [
    { ...payment, id: "deposit", recordId: "parcial", appointmentId: "linked", status: "verified", amountCOP: 20000 },
    { ...payment, id: "pending", recordId: "parcial", appointmentId: "linked", status: "pending", amountCOP: 50000 },
    { ...payment, id: "rejected", recordId: "parcial", appointmentId: "linked", status: "rejected", amountCOP: 50000 },
  ];
  const before = structuredClone(state);
  assert.deepEqual(selectServiceRecords(state, true).map(record => record.id), ["parcial", "antigua"]);
  assert.equal(recordTotals(state, state.records[1]).balance, 20000);
  assert.deepEqual(selectServiceRecords(state).map(record => record.id), [...state.records].reverse().map(record => record.id));
  assert.deepEqual(state, before);
  state.records[1].collectedCOP += 20000;
  assert.deepEqual(selectServiceRecords(state, true).map(record => record.id), ["antigua"]);
});
