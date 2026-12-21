import { money } from "@/lib/format";
import type { Appointment } from "@/lib/model";

export function calendarEventContent(appointment: Appointment) {
  const services = appointment.lines.map((line) => {
    const label = line.category === line.name
      ? line.name
      : line.category + " · " + line.name;
    return "- " + label + " — Valor base: " + money(line.baseCOP);
  });
  const total = appointment.lines.reduce((sum, line) => sum + line.baseCOP, 0);

  return {
    summary: appointment.name + " - " + appointment.phone,
    description: [
      "Servicios:",
      ...services,
      "",
      "Valor base total: " + money(total) + " COP",
    ].join("\n"),
  };
}
