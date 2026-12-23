import { DateTime } from "luxon";
import { randomUUID } from "node:crypto";
import { withServiceQuantity } from "./service-quantity";
import { allowsMultiple, MAX_SELECTED_SERVICES } from "./catalog-rules";
import {
  AppError,
  ZONE,
  type Appointment,
  type DataState,
  type Service,
  type ServiceLine,
} from "./model";
export function selectServices(
  state: DataState,
  ids: string[],
  active = true,
  quantities: Record<string, number | undefined> = {},
): (Service & { quantity?: number })[] {
  if (!ids.length || ids.length > MAX_SELECTED_SERVICES || new Set(ids).size !== ids.length)
    throw new AppError(
      "SERVICES",
      "Selecciona servicios válidos, sin repetir.",
    );
  const services = ids.map((id) =>
    state.services.find((s) => s.id === id && (!active || s.active)),
  );
  if (services.some((s) => !s))
    throw new AppError(
      "SERVICES",
      "Uno de los servicios ya no está disponible.",
    );
  const found = services as Service[],
    categories = found
      .filter((s) => !allowsMultiple(state, s.category))
      .map((s) => s.category);
  if (new Set(categories).size !== categories.length)
    throw new AppError("VARIANT", "Elige una sola opción por categoría.");
  if (Object.keys(quantities).some(id => !ids.includes(id)))
    throw new AppError("QUANTITY", "La cantidad debe corresponder a un servicio seleccionado.");
  return found.map(service => withServiceQuantity(service, quantities[service.id] ?? 1));
}
export const totalDuration = (services: Pick<Service, "durationMin">[]) =>
  services.reduce((sum, s) => sum + s.durationMin, 0);
export const totalBase = (services: Pick<Service, "baseCOP">[]) =>
  services.reduce((sum, s) => sum + s.baseCOP, 0);
export function snapshot(services: (Service & { quantity?: number })[]): ServiceLine[] {
  return services.map((s) => ({
    id: randomUUID(),
    serviceId: s.id,
    category: s.category,
    name: s.name,
    baseCOP: s.baseCOP,
    durationMin: s.durationMin,
    employeeId: null,
    ...(s.quantity !== undefined ? { quantity: s.quantity } : {}),
    ...(s.unit ? { unit: { ...s.unit } } : {}),
  }));
}
export function overlaps(a: number, b: number, c: number, d: number) {
  return a < d && b > c;
}
export function slotProblems(
  state: DataState,
  startISO: string,
  durationMin: number,
  now: DateTime = DateTime.now(),
  ignoreId?: string,
  publicPolicy = true,
): string[] {
  const { settings } = state,
    start = DateTime.fromISO(startISO, { zone: ZONE }).setZone(ZONE);
  if (!start.isValid || !Number.isInteger(durationMin) || durationMin <= 0)
    return ["Fecha o duración inválida"];
  const end = start.plus({ minutes: durationMin + settings.bufferMin }),
    a = start.toMillis(),
    b = end.toMillis(),
    issues: string[] = [];
  if (publicPolicy) {
    if (!settings.enabled || settings.capacity < 1)
      issues.push("Las reservas están desactivadas");
    if (a < now.plus({ hours: settings.leadHours }).toMillis())
      issues.push("No cumple la anticipación mínima");
    if (a > now.plus({ days: settings.horizonDays }).toMillis())
      issues.push("Fuera del periodo de reserva");
    if (
      start.second !== 0 ||
      start.millisecond !== 0 ||
      (start.hour * 60 + start.minute) % settings.stepMin !== 0
    )
      issues.push("Hora de inicio no permitida");
    const intervals =
      settings.weekly.find((d) => d.day === start.weekday)?.intervals || [];
    const within = intervals.some((i) => {
      const open = DateTime.fromISO(start.toISODate() + "T" + i.start, {
          zone: ZONE,
        }),
        close = DateTime.fromISO(start.toISODate() + "T" + i.end, { zone: ZONE });
      return a >= open.toMillis() && a <= close.toMillis();
    });
    if (!within) issues.push("Hora de inicio fuera del horario de reservas");
  }
  const manual = state.busy.some((block) =>
    overlaps(
      a,
      b,
      DateTime.fromISO(block.start).toMillis(),
      DateTime.fromISO(block.end).toMillis(),
    ),
  );
  const dated = settings.blocks.some((block) =>
    overlaps(
      a,
      b,
      DateTime.fromISO(block.date + "T" + block.start, {
        zone: ZONE,
      }).toMillis(),
      DateTime.fromISO(block.date + "T" + block.end, { zone: ZONE }).toMillis(),
    ),
  );
  if (manual || dated) issues.push("Coincide con un bloqueo de disponibilidad");
  const marks: [number, number][] = [];
  for (const item of state.appointments) {
    if (item.id === ignoreId || item.status !== "confirmed") continue;
    const c = DateTime.fromISO(item.start).toMillis(),
      d = DateTime.fromISO(item.end)
        .plus({ minutes: settings.bufferMin })
        .toMillis();
    if (overlaps(a, b, c, d))
      marks.push([Math.max(a, c), 1], [Math.min(b, d), -1]);
  }
  marks.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  let occupancy = 0,
    peak = 0;
  for (const [, delta] of marks) {
    occupancy += delta;
    peak = Math.max(peak, occupancy);
  }
  if (settings.capacity < 1 || peak >= settings.capacity)
    issues.push("Sin cupo disponible");
  return [...new Set(issues)];
}
export function slotsForDate(
  state: DataState,
  date: string,
  ids: string[],
  now: DateTime = DateTime.now(),
  quantities: Record<string, number | undefined> = {},
): string[] {
  const day = DateTime.fromISO(date, { zone: ZONE });
  if (!day.isValid || day.toISODate() !== date)
    throw new AppError("DATE", "Selecciona una fecha válida.");
  const minutes = totalDuration(selectServices(state, ids, true, quantities)),
    slots: string[] = [];
  for (let minute = 0; minute < 1440; minute += state.settings.stepMin) {
    const iso = day.startOf("day").plus({ minutes: minute }).toISO()!;
    if (!slotProblems(state, iso, minutes, now).length) slots.push(iso);
  }
  return slots;
}
export function refreshConflicts(state: DataState): void {
  for (const appointment of state.appointments) {
    const actual = DateTime.fromISO(appointment.end).diff(
      DateTime.fromISO(appointment.start),
      "minutes",
    ).minutes;
    appointment.conflicts =
      appointment.status === "confirmed"
        ? slotProblems(
            state,
            appointment.start,
            Math.max(1, Math.ceil(actual)),
            DateTime.now(),
            appointment.id,
            false,
          )
        : [];
    if (
      appointment.status === "confirmed" &&
      actual < totalDuration(appointment.lines)
    )
      appointment.conflicts.push("Duración menor a los servicios reservados");
    if (
      appointment.status === "confirmed" &&
      appointment.lines.some((line) =>
        employeeConflicts(state, appointment, line.id, line.employeeId),
      )
    )
      appointment.conflicts.push(
        "Un empleado asignado tiene otro servicio en ese horario",
      );
  }
}
export { verifiedDeposits, recordTotals } from "./finance";
export function employeeConflicts(
  state: DataState,
  appointment: Appointment,
  lineId: string,
  employeeId: string | null,
): boolean {
  if (!employeeId) return false;
  let cursor = DateTime.fromISO(appointment.start).toMillis(),
    targetStart = 0,
    targetEnd = 0;
  for (const line of appointment.lines) {
    if (line.id === lineId) {
      targetStart = cursor;
      targetEnd = cursor + line.durationMin * 60000;
    }
    cursor += line.durationMin * 60000;
  }
  for (const item of state.appointments.filter(
    (a) => a.status === "confirmed",
  )) {
    let time = DateTime.fromISO(item.start).toMillis();
    for (const line of item.lines) {
      const end = time + line.durationMin * 60000;
      if (
        line.id !== lineId &&
        line.employeeId === employeeId &&
        overlaps(targetStart, targetEnd, time, end)
      )
        return true;
      time = end;
    }
  }
  return false;
}
