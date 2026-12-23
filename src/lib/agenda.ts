import { DateTime } from "luxon";
import { ZONE, type Appointment } from "./model";
import { appointmentHasStarted } from "./appointment-checkout";

function priority(appointment: Appointment, now: number) {
  if (Date.parse(appointment.start) > now) return 1;
  return Date.parse(appointment.end) > now ? 0 : 2;
}

export function appointmentTiming(appointment: Appointment, now: number) {
  return ["En curso", "Próxima", "Pasada"][priority(appointment, now)];
}

export function selectAgendaAppointments(
  appointments: readonly Appointment[],
  filters: { status: string; date: string; search: string; checkoutOnly?: boolean },
  now: number,
) {
  const query = filters.search.toLowerCase();
  return appointments.filter(appointment =>
    (filters.status === "all" ||
      (filters.status === "upcoming" && appointment.status === "confirmed") ||
      appointment.status === filters.status) &&
    (!filters.checkoutOnly || (appointment.status === "confirmed" && appointmentHasStarted(appointment, now))) &&
    (!filters.date || DateTime.fromISO(appointment.start).setZone(ZONE).toISODate() === filters.date) &&
    (!query || (appointment.name + " " + appointment.phone + " " +
      appointment.lines.map(line => line.category + " " + line.name).join(" ")).toLowerCase().includes(query)),
  ).sort((a, b) => {
    const chronological = Date.parse(a.start) - Date.parse(b.start);
    if (filters.status !== "upcoming") return chronological;
    const aPriority = priority(a, now), bPriority = priority(b, now);
    return aPriority - bPriority || (aPriority === 2 ? -chronological : chronological);
  });
}

export function nextAgendaUpdate(appointments: readonly Appointment[], now: number) {
  return Math.min(now + 60_000, ...appointments
    .filter(appointment => appointment.status === "confirmed")
    .flatMap(appointment => [Date.parse(appointment.start), Date.parse(appointment.end)])
    .filter(time => time > now));
}
