import { DateTime } from "luxon";
import { recordTotals } from "./finance";
import { ZONE, type DataState, type ServiceLine } from "./model";

export interface StatisticsRange { from: string; to: string }
export type StatisticsPreset = "month" | "last30" | "next30";
export type StatisticsGrouping = "category" | "service";
export interface StatisticsRow {
  id: string;
  label: string;
  count: number;
  valueCOP: number;
  nails: number;
  sharePercent: number;
}
export interface DailyStatistics {
  date: string;
  scheduledCOP: number;
  performedCOP: number;
  scheduledCount: number;
  performedCount: number;
}
export interface StatisticsReport {
  daily: DailyStatistics[];
  summary: {
    scheduledCOP: number;
    scheduledServices: number;
    scheduledNails: number;
    performedCOP: number;
    performedServices: number;
    performedNails: number;
    attentions: number;
    averageCOP: number;
    balanceCOP: number;
  };
  demand: Record<StatisticsGrouping, StatisticsRow[]>;
  revenue: Record<StatisticsGrouping, StatisticsRow[]>;
  categories: StatisticsRow[];
  employees: StatisticsRow[];
}

export const MAX_STATISTICS_DAYS = 366;
export function validateStatisticsRange(range: StatisticsRange): string | null {
  const parse = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? DateTime.fromISO(value, { zone: ZONE }) : DateTime.invalid("format");
  const from = parse(range.from), to = parse(range.to);
  if (!from.isValid || !to.isValid) return "Selecciona una fecha inicial y una fecha final válidas.";
  if (to < from) return "La fecha final debe ser igual o posterior a la fecha inicial.";
  if (to.diff(from, "days").days + 1 > MAX_STATISTICS_DAYS)
    return `Selecciona hasta ${MAX_STATISTICS_DAYS} días para consultar el detalle diario.`;
  return null;
}

export function statisticsPresetRange(preset: StatisticsPreset, now: number): StatisticsRange {
  const today = DateTime.fromMillis(now, { zone: ZONE }).startOf("day");
  if (preset === "last30") return { from: today.minus({ days: 29 }).toISODate()!, to: today.toISODate()! };
  if (preset === "next30") return { from: today.toISODate()!, to: today.plus({ days: 29 }).toISODate()! };
  return { from: today.startOf("month").toISODate()!, to: today.endOf("month").toISODate()! };
}

type Rows = Map<string, StatisticsRow>;
function add(rows: Rows, id: string, label: string, line: ServiceLine, valueCOP: number) {
  const row = rows.get(id) || { id, label, count: 0, valueCOP: 0, nails: 0, sharePercent: 0 };
  row.count++;
  row.valueCOP += valueCOP;
  if (line.category === "Remiendos") row.nails += line.quantity ?? 1;
  rows.set(id, row);
}
function sorted(rows: Rows, measure: "count" | "valueCOP", totalCOP = 0): StatisticsRow[] {
  return Array.from(rows.values(), row => ({ ...row, sharePercent: totalCOP > 0 ? row.valueCOP / totalCOP * 100 : 0 }))
    .sort((a, b) => b[measure] - a[measure] || a.label.localeCompare(b.label, "es") || a.id.localeCompare(b.id));
}

export function buildStatistics(state: DataState, range: StatisticsRange, now: number): StatisticsReport {
  const error = validateStatisticsRange(range);
  if (error) throw new RangeError(error);
  const daily = new Map<string, DailyStatistics>();
  const last = DateTime.fromISO(range.to, { zone: ZONE });
  for (let day = DateTime.fromISO(range.from, { zone: ZONE }); day <= last; day = day.plus({ days: 1 })) {
    const date = day.toISODate()!;
    daily.set(date, { date, scheduledCOP: 0, performedCOP: 0, scheduledCount: 0, performedCount: 0 });
  }
  const services = new Map(state.services.map(service => [service.id, service]));
  const employees = new Map(state.employees.map(employee => [employee.id, employee]));
  const demandCategory: Rows = new Map(), demandService: Rows = new Map();
  const revenueCategory: Rows = new Map(), revenueService: Rows = new Map(), team: Rows = new Map();
  const summary: StatisticsReport["summary"] = {
    scheduledCOP: 0, scheduledServices: 0, scheduledNails: 0, performedCOP: 0,
    performedServices: 0, performedNails: 0, attentions: 0, averageCOP: 0, balanceCOP: 0,
  };
  const serviceLabel = (line: ServiceLine) => line.category === "Remiendos" ? "Remiendos"
    : `${line.category} · ${services.get(line.serviceId)?.name || line.name}`;
  for (const appointment of state.appointments) {
    if (appointment.status === "cancelled") continue;
    const start = DateTime.fromISO(appointment.start, { zone: ZONE }).setZone(ZONE);
    const day = daily.get(start.toISODate() || "");
    if (!day) continue;
    const future = appointment.status === "confirmed" && start.toMillis() > now;
    for (const line of appointment.lines) {
      add(demandCategory, line.category, line.category, line, line.baseCOP);
      add(demandService, line.serviceId, serviceLabel(line), line, line.baseCOP);
      if (!future) continue;
      day.scheduledCOP += line.baseCOP;
      day.scheduledCount++;
      summary.scheduledCOP += line.baseCOP;
      summary.scheduledServices++;
      if (line.category === "Remiendos") summary.scheduledNails += line.quantity ?? 1;
    }
  }
  for (const record of state.records) {
    if (record.status !== "active") continue;
    const day = daily.get(record.date);
    if (!day) continue;
    summary.attentions++;
    summary.balanceCOP += recordTotals(state, record).balance;
    for (const line of record.lines) {
      const value = line.baseCOP + line.extraCOP;
      day.performedCOP += value;
      day.performedCount++;
      summary.performedCOP += value;
      summary.performedServices++;
      if (line.category === "Remiendos") summary.performedNails += line.quantity ?? 1;
      add(revenueCategory, line.category, line.category, line, value);
      add(revenueService, line.serviceId, serviceLabel(line), line, value);
      const employee = line.employeeId ? employees.get(line.employeeId) : undefined;
      const label = employee ? employee.name + (employee.active ? "" : " (inactiva)")
        : line.employeeId ? "Profesional no disponible" : "Sin asignar";
      add(team, line.employeeId || "", label, line, value);
    }
  }
  summary.averageCOP = summary.attentions ? summary.performedCOP / summary.attentions : 0;
  const categories = sorted(revenueCategory, "valueCOP", summary.performedCOP);
  return {
    daily: Array.from(daily.values()), summary,
    demand: { category: sorted(demandCategory, "count"), service: sorted(demandService, "count") },
    revenue: { category: categories, service: sorted(revenueService, "valueCOP", summary.performedCOP) },
    categories, employees: sorted(team, "valueCOP", summary.performedCOP),
  };
}
