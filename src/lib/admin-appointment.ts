import { DateTime } from "luxon";
import { AppError, ZONE, type Appointment, type DataState } from "./model";
import {
  employeeConflicts,
  selectServices,
  slotProblems,
  snapshot,
  totalDuration,
} from "./domain";
import type { AdminCommand } from "./validation";
type Command = Extract<AdminCommand, { type: "appointment" }>;
export function sameAppointment(item: Appointment, input: Command) {
  return (
    item.status === "confirmed" &&
    item.name === input.name &&
    item.phone === input.phone &&
    DateTime.fromISO(item.start).toMillis() ===
      DateTime.fromISO(input.start).toMillis() &&
    JSON.stringify(
      item.lines.map((l) => ({
        serviceId: l.serviceId,
        employeeId: l.employeeId,
      })),
    ) === JSON.stringify(input.lines)
  );
}
export function prepareAppointment(
  state: DataState,
  input: Command,
  id: string,
  now: DateTime = DateTime.now(),
): Appointment {
  const old = input.id
    ? state.appointments.find((a) => a.id === input.id)
    : undefined;
  if (input.id && !old)
    throw new AppError("NOT_FOUND", "No se encontró la cita.", 404);
  if (old && old.status !== "confirmed")
    throw new AppError("STATUS", "Solo se pueden editar citas confirmadas.");
  // Retained services preserve their historical snapshot, even if now inactive.
  const services = selectServices(
    state,
    input.lines.map((l) => l.serviceId),
    false,
  );
  const lines = services.map((service, index) => {
    const retained = old?.lines.find((l) => l.serviceId === service.id);
    if (!retained && !service.active)
      throw new AppError("SERVICE", "El servicio ya no está disponible.");
    const employeeId = input.lines[index].employeeId;
    if (
      employeeId &&
      !state.employees.some((e) => e.id === employeeId && e.active)
    )
      throw new AppError(
        "EMPLOYEE",
        "Selecciona una empleada activa o Sin asignar.",
      );
    return { ...(retained || snapshot([service])[0]), employeeId };
  });
  const start = DateTime.fromISO(input.start).setZone(ZONE),
    minutes = totalDuration(lines);
  if (start.toMillis() < now.toMillis())
    throw new AppError(
      "PAST",
      "Selecciona un horario posterior a la hora actual.",
      409,
    );
  if (
    start.second ||
    start.millisecond ||
    (start.hour * 60 + start.minute) % state.settings.stepMin
  )
    throw new AppError(
      "TIME",
      "Selecciona una hora dentro de los intervalos de la agenda.",
    );
  const problems = slotProblems(
    state,
    input.start,
    minutes,
    now,
    old?.id,
    false,
  );
  if (problems.length) throw new AppError("SLOT_UNAVAILABLE", problems[0], 409);
  const at = now.toISO()!;
  const item: Appointment = {
    id: old?.id || id,
    key: old?.key || input.key,
    name: input.name,
    phone: input.phone,
    start: input.start,
    end: start.plus({ minutes }).toISO()!,
    status: "confirmed",
    lines,
    conflicts: [],
    googleEventId: old?.googleEventId || "bk" + id.replaceAll("-", ""),
    createdAt: old?.createdAt || at,
    updatedAt: at,
  };
  const others = {
    ...state,
    appointments: state.appointments.filter((a) => a.id !== item.id),
  };
  if (lines.some((l) => employeeConflicts(others, item, l.id, l.employeeId)))
    throw new AppError(
      "EMPLOYEE_BUSY",
      "Una empleada ya tiene otro servicio en ese horario.",
      409,
    );
  return item;
}
