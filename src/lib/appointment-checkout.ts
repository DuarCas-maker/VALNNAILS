import { DateTime } from "luxon";
import type { Appointment } from "./model";

export const FUTURE_CHECKOUT_MESSAGE =
  "Puedes registrar la atención y terminar la gestión desde el inicio de la cita. Los anticipos se gestionan en Abonos.";

export function appointmentHasStarted(
  appointment: Pick<Appointment, "start">,
  now: number,
): boolean {
  const start = DateTime.fromISO(appointment.start).toMillis();
  return Number.isFinite(start) && start <= now;
}
