import type { DataState } from "@/lib/model";
import { initialState } from "@/lib/catalog";
export type Cell = string | number | boolean;
export type Table = { title: string; rows: Cell[][] };
const columns = {
  Catalogo: ["id", "category", "name", "baseCOP", "durationMin", "active", "unit"],
  Empleados: ["id", "name", "active", "color"],
  Citas: [
    "id",
    "key",
    "name",
    "phone",
    "start",
    "end",
    "status",
    "conflicts",
    "googleEventId",
    "createdAt",
    "updatedAt",
    "email",
  ],
  ServiciosCita: [
    "appointmentId",
    "id",
    "serviceId",
    "category",
    "name",
    "baseCOP",
    "durationMin",
    "employeeId",
    "quantity",
    "unit",
  ],
  Abonos: [
    "id",
    "appointmentId",
    "recordId",
    "amountCOP",
    "receiptId",
    "status",
    "createdAt",
    "updatedAt",
  ],
  Registros: [
    "id",
    "appointmentId",
    "name",
    "phone",
    "date",
    "collectedCOP",
    "status",
    "createdAt",
    "updatedAt",
  ],
  ServiciosRegistro: [
    "recordId",
    "id",
    "serviceId",
    "category",
    "name",
    "baseCOP",
    "durationMin",
    "employeeId",
    "extraCOP",
    "quantity",
    "unit",
  ],
  Bloqueos: ["id", "date", "start", "end", "label"],
  BloqueosGoogle: ["id", "start", "end"],
  Auditoria: [
    "id",
    "part",
    "entity",
    "entityId",
    "action",
    "actor",
    "at",
    "before",
    "after",
  ],
};
function tab(title: string, keys: string[], objects: unknown[]): Table {
  return {
    title,
    rows: [
      keys,
      ...objects.map((obj) =>
        keys.map((k) => {
          const value = (obj as Record<string, unknown>)[k];
          return value === undefined || value === null
            ? ""
            : typeof value === "object"
              ? JSON.stringify(value)
              : (value as Cell);
        }),
      ),
    ],
  };
}
export function encodeTables(state: DataState): Table[] {
  const config = Object.entries(state.settings)
    .filter(([key]) => key !== "blocks")
    .map(([key, value]) => ({ key, value: JSON.stringify(value) }));
  const audit = state.audit.flatMap((item) => {
    const count = Math.max(
      1,
      Math.ceil(item.before.length / 30000),
      Math.ceil(item.after.length / 30000),
    );
    return Array.from({ length: count }, (_, part) => ({
      ...item,
      part,
      before: item.before.slice(part * 30000, (part + 1) * 30000),
      after: item.after.slice(part * 30000, (part + 1) * 30000),
    }));
  });
  return [
    tab("Catalogo", columns.Catalogo, state.services),
    tab("Empleados", columns.Empleados, state.employees),
    tab("Configuracion", ["key", "value"], config),
    tab("Citas", columns.Citas, state.appointments),
    tab(
      "ServiciosCita",
      columns.ServiciosCita,
      state.appointments.flatMap((a) =>
        a.lines.map((l) => ({ ...l, appointmentId: a.id })),
      ),
    ),
    tab("Abonos", columns.Abonos, state.payments),
    tab("Registros", columns.Registros, state.records),
    tab(
      "ServiciosRegistro",
      columns.ServiciosRegistro,
      state.records.flatMap((r) =>
        r.lines.map((l) => ({ ...l, recordId: r.id })),
      ),
    ),
    tab("Bloqueos", columns.Bloqueos, state.settings.blocks),
    tab("BloqueosGoogle", columns.BloqueosGoogle, state.busy),
    tab("Auditoria", columns.Auditoria, audit),
    tab(
      "Meta",
      ["key", "value"],
      [
        { key: "schemaVersion", value: state.schemaVersion },
        { key: "revision", value: state.revision },
        { key: "lastSyncAt", value: state.lastSyncAt || "" },
        { key: "syncError", value: state.syncError || "" },
        { key: "categories", value: JSON.stringify(state.categories || []) },
      ],
    ),
  ];
}
function objects(table: Table | undefined): Record<string, Cell>[] {
  if (!table?.rows.length) return [];
  const [header, ...rows] = table.rows;
  return rows
    .filter((row) => row[0] !== undefined && row[0] !== "")
    .map((row) =>
      Object.fromEntries(header.map((key, i) => [String(key), row[i] ?? ""])),
    );
}
export function decodeTables(tables: Table[]): DataState {
  const get = (title: string) => objects(tables.find((t) => t.title === title)),
    state = initialState(),
    meta = Object.fromEntries(get("Meta").map((row) => [row.key, row.value]));
  if (Number(meta.schemaVersion) !== 1) throw new Error("UNSUPPORTED_SCHEMA");
  state.revision = Number(meta.revision);
  state.lastSyncAt = meta.lastSyncAt ? String(meta.lastSyncAt) : null;
  state.syncError = meta.syncError ? String(meta.syncError) : null;
  for (const row of get("Configuracion"))
    if (String(row.key) in state.settings && row.key !== "blocks")
      Object.assign(state.settings, {
        [String(row.key)]: JSON.parse(String(row.value)),
      });
  state.settings.blocks = get(
    "Bloqueos",
  ) as unknown as DataState["settings"]["blocks"];
  state.services = get("Catalogo") as unknown as DataState["services"];
  if (meta.categories) state.categories = JSON.parse(String(meta.categories));
  state.employees = get("Empleados") as unknown as DataState["employees"];
  state.employees.forEach(e => { if (!e.color) delete e.color; });
  state.busy = get("BloqueosGoogle") as unknown as DataState["busy"];
  const lines = get("ServiciosCita"),
    recordLines = get("ServiciosRegistro");
  state.appointments = get("Citas").map((row) => ({
    ...Object.fromEntries(Object.entries(row).filter(([key, value]) => key !== "email" || !!value)),
    conflicts: JSON.parse(String(row.conflicts || "[]")),
    lines: lines
      .filter((l) => l.appointmentId === row.id)
      .map(({ appointmentId, ...l }) => {
        void appointmentId;
        if (!l.quantity) delete l.quantity;
        return { ...l, employeeId: l.employeeId || null };
      }),
  })) as unknown as DataState["appointments"];
  state.payments = get("Abonos").map((row) => ({
    ...row,
    appointmentId: row.appointmentId || null,
    recordId: row.recordId || null,
    receiptId: row.receiptId || null,
  })) as unknown as DataState["payments"];
  state.records = get("Registros").map((row) => ({
    ...row,
    appointmentId: row.appointmentId || null,
    lines: recordLines
      .filter((l) => l.recordId === row.id)
      .map(({ recordId, ...l }) => {
        void recordId;
        if (!l.quantity) delete l.quantity;
        return { ...l, employeeId: l.employeeId || null };
      }),
  })) as unknown as DataState["records"];
  const audit = get("Auditoria"),
    ids = [...new Set(audit.map((row) => row.id))];
  state.audit = ids.map((id) => {
    const parts = audit
        .filter((row) => row.id === id)
        .sort((a, b) => Number(a.part) - Number(b.part)),
      first = parts[0];
    return {
      id: String(first.id),
      entity: String(first.entity),
      entityId: String(first.entityId),
      action: String(first.action),
      actor: String(first.actor),
      at: String(first.at),
      before: parts.map((p) => p.before).join(""),
      after: parts.map((p) => p.after).join(""),
    };
  });
  if (
    !Number.isInteger(state.revision) ||
    !state.services.length ||
    state.services.some(
      (s) =>
        !Number.isSafeInteger(s.baseCOP) ||
        !Number.isSafeInteger(s.durationMin),
    )
  )
    throw new Error("INVALID_SHEET_DATA");
  for (const item of [...state.services, ...state.appointments.flatMap(a => a.lines), ...state.records.flatMap(r => r.lines)]) {
    const raw = (item as unknown as { unit?: unknown }).unit;
    if (typeof raw === "string") { if (raw) item.unit = JSON.parse(raw); else delete item.unit; }
  }
  return state;
}
