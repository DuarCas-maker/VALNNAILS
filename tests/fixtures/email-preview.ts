import { initialState } from "../../src/lib/catalog";
import type { Appointment, ServiceLine, ServiceRecord } from "../../src/lib/model";

export const EMAIL_PREVIEW_NOW = Date.parse("2026-12-23T20:00:00-05:00");
const line: ServiceLine = { id: "line", serviceId: "semi-manos", category: "Semipermanente", name: "Manos",
  baseCOP: 45000, durationMin: 60, employeeId: null };
export function emailAppointment(id: string, start: string, status: Appointment["status"] = "confirmed"): Appointment {
  return { id, key: id, name: "Clienta de ejemplo " + id, phone: "+573000000000", email: "clienta@example.test", start,
    end: new Date(Date.parse(start) + 3600_000).toISOString(), status, lines: [{ ...line, id: id + "-line" }],
    conflicts: [], googleEventId: id, createdAt: "2026-12-22T09:00:00-05:00", updatedAt: start };
}
export function emailPreviewState() {
  const state = initialState();
  const record = (id: string, name: string, date: string, status: ServiceRecord["status"] = "active"): ServiceRecord => ({
    id, name, date, status, phone: "+573000000000", appointmentId: null, collectedCOP: 30000,
    lines: [{ ...line, id: id + "-line", extraCOP: 5000 }], createdAt: date + "T14:00:00-05:00", updatedAt: date + "T14:00:00-05:00",
  });
  state.records = [record("hoy", "María · ejemplo", "2026-12-23"), record("sin-cita", "Valentina · ejemplo", "2026-12-23"),
    record("anulada", "Anulada", "2026-12-23", "annulled"), record("ayer", "Ayer", "2026-12-22")];
  state.appointments = [emailAppointment("mañana-tarde", "2026-12-24T14:00:00-05:00"),
    emailAppointment("mañana-temprano", "2026-12-24T09:00:00-05:00"),
    emailAppointment("cancelada", "2026-12-24T10:00:00-05:00", "cancelled"),
    emailAppointment("pasada", "2026-12-20T15:00:00-05:00"),
    emailAppointment("hoy", "2026-12-23T18:00:00-05:00"),
    emailAppointment("completada", "2026-12-23T09:00:00-05:00", "completed")];
  state.payments = [{ id: "pending", appointmentId: "mañana-temprano", recordId: null, status: "pending", amountCOP: 20000,
    receiptId: "private-receipt", createdAt: "2026-12-23T08:00:00-05:00", updatedAt: "2026-12-23T08:00:00-05:00" }];
  return state;
}
