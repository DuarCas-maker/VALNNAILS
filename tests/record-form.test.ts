import { test } from "node:test";
import assert from "node:assert/strict";
import {
  firstRecordIssue,
  validateRecordBlock,
  type RecordFormDraft,
} from "../src/lib/record-form";

const draft = (): RecordFormDraft => ({
  name: "Clienta de prueba",
  phone: "+570000000000",
  date: "2026-12-21",
  lines: [{ serviceId: "semi-manos", employeeId: null, baseCOP: 50000, extraCOP: 0 }],
  collectedCOP: 0,
  reason: "Servicio realizado",
});

test("el avance revisa solo el bloque activo y el envío revisa todos", () => {
  const data = { ...draft(), name: "", lines: [], reason: "" };
  assert.equal(validateRecordBlock(3, data)?.field, "reason");
  assert.equal(firstRecordIssue(data)?.section, 1);
  data.name = "Clienta de prueba";
  assert.equal(firstRecordIssue(data)?.field, "servicePicker");
});

test("la validación del contacto y la fecha reutiliza el contrato de servidor", () => {
  assert.equal(validateRecordBlock(1, { ...draft(), phone: "abc" })?.field, "phone");
  assert.equal(validateRecordBlock(1, { ...draft(), date: "2026-02-30" })?.field, "date");
  assert.equal(validateRecordBlock(1, { ...draft(), name: "  " })?.field, "name");
  assert.equal(validateRecordBlock(1, { ...draft(), phone: "+57 (000) 000-0000" }), null);
});

test("un extra inválido se asocia a la ficha exacta y no permite continuar", () => {
  for (const extraCOP of [-1, 0.5, NaN, Infinity, 1000000001]) {
    const data = draft();
    data.lines.push({ serviceId: "depilacion-cejas", employeeId: null, extraCOP });
    assert.equal(validateRecordBlock(2, data)?.field, "line-1-extraCOP");
  }
});

test("extras cero, superiores al rango y bases históricas siguen siendo válidos", () => {
  const data = draft();
  for (const extraCOP of [0, 80000, 1000000000]) {
    data.lines[0].extraCOP = extraCOP;
    assert.equal(validateRecordBlock(2, data), null);
  }
  assert.equal(data.lines[0].baseCOP, 50000);
});

test("cobro valida pago y motivo sin exigir saldo pagado ni asignación", () => {
  assert.equal(firstRecordIssue(draft()), null);
  assert.equal(validateRecordBlock(3, { ...draft(), collectedCOP: -1 })?.field, "collectedCOP");
  assert.equal(validateRecordBlock(3, { ...draft(), reason: "" })?.field, "reason");
  assert.equal(validateRecordBlock(3, { ...draft(), collectedCOP: 100000 }), null);
});
