import { DateTime } from "luxon";
import { ZONE, type Appointment, type Settings } from "./model";
export function suggestedAppointmentStart(
  settings: Settings,
  now: DateTime = DateTime.now(),
) {
  const local = now.setZone(ZONE);
  for (let offset = 0; offset < 14; offset++) {
    const day = local.startOf("day").plus({ days: offset });
    const ranges = [
      ...(settings.weekly.find((d) => d.day === day.weekday)?.intervals || []),
    ].sort((a, b) => a.start.localeCompare(b.start));
    for (const range of ranges) {
      const open =
        Number(range.start.slice(0, 2)) * 60 + Number(range.start.slice(3));
      const close =
        Number(range.end.slice(0, 2)) * 60 + Number(range.end.slice(3));
      const minute =
        Math.ceil(
          Math.max(open, offset ? 0 : local.hour * 60 + local.minute + 1) /
            settings.stepMin,
        ) * settings.stepMin;
      if (minute + settings.bufferMin < close)
        return day.plus({ minutes: minute });
    }
  }
  return local
    .plus({ days: 1 })
    .set({ hour: 9, minute: 0, second: 0, millisecond: 0 });
}
export interface CalendarSegment {
  id: string;
  appointment: Appointment;
  service: string;
  employeeId: string | null;
  start: number;
  end: number;
}
export function calendarSegments(
  appointments: Appointment[],
): CalendarSegment[] {
  return appointments.flatMap((appointment) => {
    let cursor = DateTime.fromISO(appointment.start).toMillis();
    return appointment.lines.map((line) => {
      const start = cursor;
      cursor += line.durationMin * 60_000;
      return {
        id: line.id,
        appointment,
        service:
          line.category === line.name
            ? line.name
            : line.category + " · " + line.name,
        employeeId: line.employeeId,
        start,
        end: cursor,
      };
    });
  });
}
export function segmentsOnDay(segments: CalendarSegment[], date: string) {
  const day = DateTime.fromISO(date, { zone: ZONE });
  const from = day.startOf("day").toMillis(),
    until = day.plus({ days: 1 }).startOf("day").toMillis();
  return segments
    .filter((s) => s.start < until && s.end > from)
    .map((s) => ({
      ...s,
      start: Math.max(from, s.start),
      end: Math.min(until, s.end),
    }));
}
export function layoutSegments(segments: CalendarSegment[]) {
  const sorted = [...segments].sort(
    (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id),
  );
  const result: (CalendarSegment & { column: number; columns: number })[] = [];
  let group: typeof result = [],
    ends: number[] = [],
    groupEnd = 0;
  function flush() {
    group.forEach((s) => {
      s.columns = ends.length;
    });
    result.push(...group);
    group = [];
    ends = [];
  }
  for (const segment of sorted) {
    if (group.length && segment.start >= groupEnd) flush();
    let column = ends.findIndex((end) => end <= segment.start);
    if (column < 0) column = ends.length;
    ends[column] = segment.end;
    groupEnd = Math.max(group.length ? groupEnd : 0, segment.end);
    group.push({ ...segment, column, columns: 1 });
  }
  flush();
  return result;
}
