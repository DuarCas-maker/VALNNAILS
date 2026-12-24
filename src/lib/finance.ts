import type { Appointment, DataState, ServiceRecord } from "./model";
export function appointmentBase(appointment: Pick<Appointment, "lines">): number {
  return appointment.lines.reduce((sum, line) => sum + line.baseCOP, 0);
}
export function verifiedDeposits(
  state: DataState,
  appointmentId: string | null,
  recordId: string | null = null,
): number {
  return state.payments
    .filter(
      (p) =>
        p.status === "verified" &&
        ((appointmentId && p.appointmentId === appointmentId) ||
          (recordId && p.recordId === recordId)),
    )
    .reduce((sum, p) => sum + p.amountCOP, 0);
}
export function recordTotals(state: DataState, record: ServiceRecord) {
  const total = record.lines.reduce(
      (sum, l) => sum + l.baseCOP + l.extraCOP,
      0,
    ),
    deposit = verifiedDeposits(state, record.appointmentId, record.id),
    paid = deposit + record.collectedCOP;
  return {
    total,
    deposit,
    paid,
    balance: Math.max(0, total - paid),
    credit: Math.max(0, paid - total),
    settled: paid >= total,
  };
}

export function selectServiceRecords(state: DataState, unpaidOnly = false) {
  return state.records.filter(record => !unpaidOnly ||
    (record.status === "active" && recordTotals(state, record).balance > 0)).reverse();
}
