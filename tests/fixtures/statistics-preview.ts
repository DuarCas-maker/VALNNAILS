import { randomUUID } from "node:crypto";
import { DateTime } from "luxon";
import { initialState } from "../../src/lib/catalog";
import { ZONE, type ServiceLine } from "../../src/lib/model";

/** Fictitious data for the statistics demo and component integration checks. */
export function statisticsPreviewState(now: number) {
  const state = initialState(true);
  const today = DateTime.fromMillis(now, { zone: ZONE }).startOf("day");
  state.employees.push({ id: "inactive-demo", name: "Profesional histórica", active: false });
  for (let index = 0; index < 36; index++) {
    const start = today.plus({ days: index - 24, hours: 9 + index % 5 });
    const services = index % 3 === 0 ? [state.services[index % 16], state.services[19]] : [state.services[index % 19]];
    const lines: ServiceLine[] = services.map((service, j) => {
      const quantity = service.category === "Remiendos" ? index % 5 + 1 : 1;
      return { ...service, id: randomUUID(), serviceId: service.id,
        name: service.category === "Remiendos" ? `${quantity} uñas` : service.name,
        baseCOP: service.baseCOP * quantity, durationMin: service.durationMin * quantity,
        employeeId: index % 7 === 0 ? null : state.employees[(index + j) % state.employees.length].id,
        ...(service.category === "Remiendos" ? { quantity } : {}) };
    });
    const id = randomUUID();
    const performed = start.toMillis() <= now && index % 8 !== 0;
    const created = start.minus({ days: 2 }).toISO()!;
    state.appointments.push({ id, key: randomUUID(), name: `Clienta ficticia ${index + 1}`, phone: "+5700000000",
      start: start.toISO()!, end: start.plus({ minutes: lines.reduce((sum, line) => sum + line.durationMin, 0) }).toISO()!,
      status: index === 34 ? "cancelled" : performed ? "completed" : "confirmed", lines, conflicts: [],
      googleEventId: id, createdAt: created, updatedAt: created });
    if (performed) state.records.push({ id: randomUUID(), appointmentId: id, name: `Clienta ficticia ${index + 1}`,
      phone: "+5700000000", date: start.toISODate()!, lines: lines.map(line => ({ ...line, extraCOP: index % 4 * 5000 })),
      collectedCOP: index % 3 === 0 ? 0 : lines.reduce((sum, line) => sum + line.baseCOP + index % 4 * 5000, 0),
      status: index === 2 ? "annulled" : "active", createdAt: created, updatedAt: created });
  }
  return state;
}
