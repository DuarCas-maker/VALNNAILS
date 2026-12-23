import { AppError, type DataState, type ServiceLine } from "@/lib/model";
import { settingsSchema } from "@/lib/validation";
import type { Database } from "@/lib/database.types";
import { catalogCategories } from "@/lib/catalog-rules";

type FieldColumns = {
  [Name in "categories" | "services" | "employees" | "appointments" | "records" | "payments" | "audit" | "busy"]:
    keyof Database["public"]["Tables"][`valn_${Name}`]["Row"];
} & { lines: keyof Database["public"]["Tables"]["valn_appointment_lines"]["Row"] };

type Row = Record<string, unknown>;
export interface DatabaseState {
  meta: Row;
  services: Row[];
  categories?: Row[];
  employees: Row[];
  appointments: Row[];
  appointment_lines: Row[];
  records: Row[];
  record_lines: Row[];
  payments: Row[];
  audit: Row[];
  busy: Row[];
}
const fields = {
  categories: { id: "id", name: "name", selection: "selection", description: "description", imageId: "image_id" },
  services: { id: "id", category: "category", name: "name", baseCOP: "base_cop", durationMin: "duration_min", active: "active", unit: "unit" },
  employees: { id: "id", name: "name", active: "active", color: "color" },
  appointments: { id: "id", key: "booking_key", name: "name", phone: "phone", email: "email", start: "starts_at", end: "ends_at", status: "status", conflicts: "conflicts", googleEventId: "google_event_id", createdAt: "created_at", updatedAt: "updated_at" },
  records: { id: "id", appointmentId: "appointment_id", name: "name", phone: "phone", date: "service_date", collectedCOP: "collected_cop", status: "status", createdAt: "created_at", updatedAt: "updated_at" },
  payments: { id: "id", appointmentId: "appointment_id", recordId: "record_id", amountCOP: "amount_cop", receiptId: "receipt_id", status: "status", createdAt: "created_at", updatedAt: "updated_at" },
  audit: { id: "id", entity: "entity", entityId: "entity_id", action: "action", before: "before_value", after: "after_value", actor: "actor", at: "at" },
  busy: { id: "id", start: "starts_at", end: "ends_at" },
  lines: { id: "id", serviceId: "service_id", category: "category", name: "name", baseCOP: "base_cop", durationMin: "duration_min", employeeId: "employee_id", quantity: "quantity", unit: "unit" },
} satisfies { [Name in keyof FieldColumns]: Record<string, FieldColumns[Name]> };

function encode(value: object, map: Record<string, string>, position: number): Row {
  return { position, ...Object.fromEntries(Object.entries(map).map(([app, db]) => [db, (value as Row)[app]])) };
}
function decode(value: Row, map: Record<string, string>): Row {
  const decoded = Object.fromEntries(Object.entries(map).map(([app, db]) => [app, value[db]]));
  if ("color" in decoded && !decoded.color) delete decoded.color;
  if ("email" in decoded && !decoded.email) delete decoded.email;
  if (decoded.quantity == null) delete decoded.quantity;
  if (decoded.unit == null) delete decoded.unit;
  if (decoded.imageId == null) delete decoded.imageId;
  if (decoded.description == null) delete decoded.description;
  for (const key of ["start", "end", "createdAt", "updatedAt", "at"])
    if (typeof decoded[key] === "string") decoded[key] = new Date(decoded[key] as string).toISOString();
  return decoded;
}
export function encodeDatabase(state: DataState): DatabaseState {
  return {
    meta: { singleton: true, schema_version: state.schemaVersion, revision: state.revision, settings: state.settings, last_sync_at: state.lastSyncAt, sync_error: state.syncError },
    services: state.services.map((v, i) => encode(v, fields.services, i)),
    categories: catalogCategories(state).map((v, i) => encode(v, fields.categories, i)),
    employees: state.employees.map((v, i) => encode(v, fields.employees, i)),
    appointments: state.appointments.map((v, i) => encode(v, fields.appointments, i)),
    appointment_lines: state.appointments.flatMap(v => v.lines.map((l, i) => ({ ...encode(l, fields.lines, i), appointment_id: v.id }))),
    records: state.records.map((v, i) => encode(v, fields.records, i)),
    record_lines: state.records.flatMap(v => v.lines.map((l, i) => ({ ...encode(l, fields.lines, i), record_id: v.id, extra_cop: l.extraCOP }))),
    payments: state.payments.map((v, i) => encode(v, fields.payments, i)),
    audit: state.audit.map((v, i) => encode(v, fields.audit, i)),
    busy: state.busy.map((v, i) => encode(v, fields.busy, i)),
  };
}
export function decodeDatabase(input: unknown): DataState {
  if (!input || typeof input !== "object") throw new AppError("STORAGE_SCHEMA", "Falta preparar el esquema de Supabase.", 503);
  const db = input as DatabaseState;
  const settings = settingsSchema.safeParse(db.meta?.settings);
  if (db.meta?.schema_version !== 1 || !Number.isSafeInteger(db.meta?.revision) ||
    !settings.success ||
    Object.keys(fields).filter(k => k !== "lines" && k !== "categories").some(k => !Array.isArray(db[k as keyof DatabaseState])) ||
    !Array.isArray(db.appointment_lines) || !Array.isArray(db.record_lines))
    throw new AppError("STORAGE_SCHEMA", "El esquema de Supabase no es compatible.", 503);
  const line = (value: Row) => decode(value, fields.lines) as unknown as ServiceLine;
  const services = db.services.map(v => decode(v, fields.services)) as unknown as DataState["services"];
  const categories = db.categories?.map(v => decode(v, fields.categories)) as unknown as DataState["categories"];
  return {
    schemaVersion: 1, revision: Number(db.meta.revision), settings: settings.data!,
    services, categories: catalogCategories({ services, categories }),
    employees: db.employees.map(v => decode(v, fields.employees)) as unknown as DataState["employees"],
    appointments: db.appointments.map(v => ({ ...decode(v, fields.appointments), lines: db.appointment_lines.filter(l => l.appointment_id === v.id).map(line) })) as unknown as DataState["appointments"],
    records: db.records.map(v => ({ ...decode(v, fields.records), lines: db.record_lines.filter(l => l.record_id === v.id).map(l => ({ ...line(l), extraCOP: Number(l.extra_cop) })) })) as unknown as DataState["records"],
    payments: db.payments.map(v => decode(v, fields.payments)) as unknown as DataState["payments"],
    audit: db.audit.map(v => decode(v, fields.audit)) as unknown as DataState["audit"],
    busy: db.busy.map(v => decode(v, fields.busy)) as unknown as DataState["busy"],
    lastSyncAt: db.meta.last_sync_at ? new Date(String(db.meta.last_sync_at)).toISOString() : null,
    syncError: db.meta.sync_error as string | null,
  };
}
