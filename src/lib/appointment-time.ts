import { DateTime } from "luxon";
import { AppError, ZONE } from "./model";

export const PAST_APPOINTMENT_MESSAGE =
  "No puedes crear agendamientos en el pasado. Para registrar una atención pasada, ve a Servicios realizados.";

export function validateAdminAppointmentStart(
  startISO: string,
  now: DateTime = DateTime.now(),
) {
  const start = DateTime.fromISO(startISO).setZone(ZONE);
  if (!start.isValid)
    throw new AppError("DATE", "Selecciona una fecha y hora válidas.");
  if (start.toMillis() < now.toMillis())
    throw new AppError("PAST", PAST_APPOINTMENT_MESSAGE, 409);
  if (start.second !== 0 || start.millisecond !== 0)
    throw new AppError("TIME", "Selecciona una hora con precisión de minutos.");
  return start;
}
