import { DateTime } from "luxon";
import { businessName } from "./branding";
import { ADMIN_CHECKOUT_PATH, ADMIN_UNPAID_RECORDS_PATH } from "./admin-navigation";
import { selectAgendaAppointments } from "./agenda";
import { appointmentBase, recordTotals, selectServiceRecords } from "./finance";
import { localTime, money, priceRange } from "./format";
import { ZONE, type Appointment, type DataState, type Payment, type ServiceLine } from "./model";

export interface EmailContent { subject: string; html: string; text: string }

export function escapeEmail(value: string) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}
function fullDate(iso: string) {
  return DateTime.fromISO(iso, { zone: ZONE }).setZone(ZONE).setLocale("es-CO").toFormat("cccc d 'de' LLLL 'de' yyyy");
}
function serviceName(line: ServiceLine) {
  return line.category === "Remiendos"
    ? `Remiendos · ${line.quantity ?? 1} ${(line.quantity ?? 1) === 1 ? "uña" : "uñas"}`
    : line.category + " · " + line.name;
}
const serviceList = (lines: ServiceLine[]) => lines.map(serviceName).join(" / ");
const paragraph = (text: string) => `<p style="margin:0 0 12px;line-height:1.6">${text}</p>`;
const heading = (title: string, subtitle: string) => `<h2 style="margin:28px 0 5px;color:#48245E;font:normal 24px Georgia,serif">${escapeEmail(title)}</h2><p style="margin:0 0 14px;color:#6B5B73;font-size:13px">${escapeEmail(subtitle)}</p>`;
const empty = (text: string) => paragraph(`<span style="color:#6B5B73">${escapeEmail(text)}</span>`);
function detail(title: string, description: string, amount?: string) {
  return `<tr><td style="padding:13px 0;border-bottom:1px solid #E5D5ED;overflow-wrap:anywhere"><strong style="color:#322139">${escapeEmail(title)}</strong><br><span style="color:#6B5B73;font-size:13px">${escapeEmail(description)}</span>${amount ? `<br><span style="font-size:13px;color:#48245E">${escapeEmail(amount)}</span>` : ""}</td></tr>`;
}
const table = (rows: string) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;table-layout:fixed">${rows}</table>`;
function frame(name: string, eyebrow: string, title: string, preview: string, body: string) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeEmail(title)}</title></head><body style="margin:0;padding:0;background:#FAF7F2;color:#322139;font:15px Arial,Helvetica,sans-serif"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeEmail(preview)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF7F2"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border:1px solid #E5D5ED;border-radius:16px;overflow:hidden"><tr><td style="padding:30px 24px 25px;background:#48245E;color:#FFFFFF"><p style="margin:0 0 22px;font:normal 26px Georgia,serif;letter-spacing:3px">${escapeEmail(name)}</p><p style="margin:0 0 8px;font-size:11px;letter-spacing:2px;color:#E5D5ED;text-transform:uppercase">${escapeEmail(eyebrow)}</p><h1 style="margin:0;font:normal 32px/1.2 Georgia,serif">${escapeEmail(title)}</h1></td></tr><tr><td style="padding:24px;overflow-wrap:anywhere">${body}</td></tr><tr><td style="padding:20px 24px;border-top:1px solid #E5D5ED;color:#6B5B73;font-size:12px;line-height:1.6">${escapeEmail(name)} · Todos los horarios corresponden a Colombia.<br>Este correo contiene información de tu agenda.</td></tr></table></td></tr></table></body></html>`;
}

export function buildConfirmationEmail(appointment: Appointment, payments: Payment[], name?: string, test = false): EmailContent {
  const brand = businessName(name), base = appointmentBase(appointment);
  const linked = payments.filter(payment => payment.appointmentId === appointment.id);
  const pending = linked.filter(payment => payment.status === "pending").reduce((sum, payment) => sum + payment.amountCOP, 0);
  const verified = linked.filter(payment => payment.status === "verified").reduce((sum, payment) => sum + payment.amountCOP, 0);
  const rejected = linked.filter(payment => payment.status === "rejected").reduce((sum, payment) => sum + payment.amountCOP, 0);
  const deposit = [pending ? `Abono pendiente de revisión: ${money(pending)}.` : "",
    verified ? `Abono verificado: ${money(verified)}.` : "",
    rejected ? `Abono rechazado: ${money(rejected)}. Comunícate con nosotros para revisarlo.` : ""].filter(Boolean).join(" ") || "No registraste un abono al reservar.";
  const date = `${fullDate(appointment.start)} · ${localTime(appointment.start)}`;
  const body = (test ? paragraph("<strong>Correo de prueba con datos ficticios. No se ha creado ninguna cita.</strong>") : "")
    + paragraph(`Hola, <strong>${escapeEmail(appointment.name)}</strong>. Ya reservamos tu espacio. Te esperamos para tu próxima visita.`)
    + `<div style="padding:20px;background:#F4EDF7;border-radius:10px;margin:20px 0"><p style="margin:0 0 6px;color:#6B5B73;font-size:12px">TU PRÓXIMA VISITA</p><p style="margin:0;font:normal 23px/1.4 Georgia,serif;color:#48245E">${escapeEmail(date)}</p></div>`
    + heading("Lo que elegiste", "Servicios de tu reserva")
    + table(appointment.lines.map(line => detail(serviceName(line), `${line.durationMin} min`, money(line.baseCOP) + " base")).join(""))
    + `<p style="margin:18px 0 6px"><strong>Valor orientativo: ${escapeEmail(priceRange(base))}</strong></p>`
    + paragraph('<span style="font-size:13px;color:#6B5B73">El valor final se confirma al realizar la atención, según los servicios y extras.</span>')
    + heading("Tu abono", "La reserva y la revisión del abono son procesos separados")
    + paragraph(escapeEmail(deposit))
    + paragraph('¿Necesitas hacer un cambio? <strong>Responde a este correo</strong> para comunicarte con nosotros.');
  return {
    subject: `Tu cita está confirmada · ${brand}`,
    html: frame(brand, test ? "Confirmación de prueba" : "Reserva confirmada", "Tu próxima visita, lista.", date, body),
    text: (test ? "PRUEBA CON DATOS FICTICIOS. No se ha creado ninguna cita.\n\n" : "") + `Hola, ${appointment.name}. Tu cita en ${brand} está confirmada.\n\n${date} (Colombia)\n\n${appointment.lines.map(line => `${serviceName(line)} · ${line.durationMin} min · ${money(line.baseCOP)} base`).join("\n")}\n\nValor orientativo: ${priceRange(base)}. El valor final se confirma al realizar la atención, según servicios y extras.\n${deposit}\n\nPara hacer un cambio, responde a este correo.`,
  };
}

export function buildTestConfirmationEmail(state: DataState, id: string, now: number): EmailContent {
  const service = state.services.find(item => item.active && !item.unit);
  const start = DateTime.fromMillis(now, { zone: ZONE }).plus({ days: 1 }).set({ hour: 10, minute: 0, second: 0, millisecond: 0 });
  const minutes = service?.durationMin || 60;
  const appointment: Appointment = {
    id, key: id, name: "Clienta de prueba", phone: "", start: start.toISO()!, end: start.plus({ minutes }).toISO()!,
    status: "confirmed", conflicts: [], googleEventId: "", createdAt: new Date(now).toISOString(), updatedAt: new Date(now).toISOString(),
    lines: [{ id: "test-line", serviceId: service?.id || "test-service", category: service?.category || "Servicio de ejemplo",
      name: service?.name || "Servicio de prueba", baseCOP: service?.baseCOP ?? 50000, durationMin: minutes, employeeId: null }],
  };
  return buildConfirmationEmail(appointment, [], state.settings.name, true);
}

export function dailyEmailReport(state: DataState, now: number) {
  const local = DateTime.fromMillis(now, { zone: ZONE });
  const today = local.toISODate()!, tomorrow = local.plus({ days: 1 }).toISODate()!;
  const records = state.records.filter(record => record.status === "active" && record.date === today)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const appointments = selectAgendaAppointments(state.appointments, { status: "upcoming", date: tomorrow, search: "" }, now);
  const checkout = selectAgendaAppointments(state.appointments, { status: "upcoming", date: "", search: "", checkoutOnly: true }, now);
  const unpaidRecords = selectServiceRecords(state, true);
  const totals = records.reduce((sum, record) => {
    const value = recordTotals(state, record);
    return { services: sum.services + record.lines.length, valueCOP: sum.valueCOP + value.total,
      collectedCOP: sum.collectedCOP + value.paid, balanceCOP: sum.balanceCOP + value.balance };
  }, { services: 0, valueCOP: 0, collectedCOP: 0, balanceCOP: 0 });
  return { today, tomorrow, records, appointments, checkout, unpaidRecords, totals,
    empty: !records.length && !appointments.length && !checkout.length && !unpaidRecords.length };
}

export function buildDailyEmail(state: DataState, now: number, appUrl: string, includeEmpty = false): EmailContent | null {
  const report = dailyEmailReport(state, now);
  if (report.empty && !includeEmpty) return null;
  const brand = businessName(state.settings.name), date = fullDate(report.today);
  const origin = new URL(appUrl);
  if (!["https:", "http:"].includes(origin.protocol)) throw new Error("EMAIL_URL");
  const manage = origin.origin + ADMIN_CHECKOUT_PATH;
  const payments = origin.origin + ADMIN_UNPAID_RECORDS_PATH;
  const preview = `${report.records.length} atenciones hoy · ${report.appointments.length} citas mañana · ${report.checkout.length} por gestionar · ${report.unpaidRecords.length} pendientes de pago`;
  const checkoutCount = `${report.checkout.length === 1 ? "cita lista" : "citas listas"} para terminar la gestión`;
  const unpaidCount = report.unpaidRecords.length === 1 ? "atención realizada pendiente de pago" : "atenciones realizadas pendientes de pago";
  const todayRows = report.records.map(record => {
    const total = recordTotals(state, record);
    return detail(record.name, serviceList(record.lines), `${money(total.total)} realizados · ${money(total.paid)} cobrados${total.balance ? ` · ${money(total.balance)} de saldo` : ""}`);
  }).join("");
  const tomorrowRows = report.appointments.map(appointment => detail(`${localTime(appointment.start)} · ${appointment.name}`,
    serviceList(appointment.lines), `${money(appointmentBase(appointment))} base`)).join("");
  const checkoutRows = report.checkout.map(appointment => detail(appointment.name,
    `${fullDate(appointment.start)} · ${localTime(appointment.start)} · ${serviceList(appointment.lines)}`)).join("");
  const unpaidRows = report.unpaidRecords.map(record => detail(record.name,
    `${fullDate(record.date)} · ${serviceList(record.lines)}`, `Saldo pendiente: ${money(recordTotals(state, record).balance)}`)).join("");
  const body = paragraph(escapeEmail(date))
    + `<div style="background:#F4EDF7;border-radius:10px;padding:20px;margin:20px 0"><p style="margin:0 0 12px;font-size:13px;color:#6B5B73">${report.records.length} atenciones · ${report.totals.services} servicios realizados</p><p style="margin:0 0 5px;font-size:12px;color:#6B5B73">VALOR REALIZADO HOY</p><p style="margin:0 0 14px;font:normal 34px Georgia,serif;color:#48245E">${escapeEmail(money(report.totals.valueCOP))}</p><p style="margin:0;font-size:13px;line-height:1.8">Cobrado: <strong>${escapeEmail(money(report.totals.collectedCOP))}</strong><br>Saldo de estas atenciones: <strong>${escapeEmail(money(report.totals.balanceCOP))}</strong></p></div>`
    + heading("Así fue tu día", "Atenciones registradas hoy, incluidas las que no tenían reserva")
    + (todayRows ? table(todayRows) : empty("Hoy no hay atenciones registradas."))
    + heading("Tu agenda de mañana", `${fullDate(report.tomorrow)} · ${report.appointments.length} citas`)
    + (tomorrowRows ? table(tomorrowRows) : empty("Mañana no tienes citas confirmadas."))
    + `<div style="margin:28px 0 18px;padding:20px;background:#F4EDF7;border:1px solid #E5D5ED;border-radius:10px"><h2 style="margin:0 0 12px;color:#48245E;font:normal 24px Georgia,serif">Pendientes por gestionar agendamiento</h2><p style="margin:0 0 5px;font-size:14px;color:#48245E"><strong style="font:normal 34px Georgia,serif">${report.checkout.length}</strong> ${checkoutCount}</p><p style="margin:0 0 16px;color:#6B5B73;font-size:12px">Todas las fechas · pendientes de registrar la atención y completar la gestión</p><p style="margin:0 0 18px"><a href="${escapeEmail(manage)}" style="display:inline-block;background:#48245E;color:#FFFFFF;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Ver todos los pendientes</a></p>${checkoutRows ? table(checkoutRows) : empty("Tu agenda está al día: no hay citas listas para terminar la gestión.")}</div>`
    + paragraph('<span style="font-size:12px;color:#6B5B73">El enlace abre Agendamiento con el filtro «Listas para terminar la gestión». Si necesitas ingresar, el filtro se conserva.</span>')
    + `<div style="margin:28px 0 18px;padding:20px;background:#F4EDF7;border:1px solid #E5D5ED;border-radius:10px"><h2 style="margin:0 0 12px;color:#48245E;font:normal 24px Georgia,serif">Pendientes de pago</h2><p style="margin:0 0 5px;font-size:14px;color:#48245E"><strong style="font:normal 34px Georgia,serif">${report.unpaidRecords.length}</strong> ${unpaidCount}</p><p style="margin:0 0 16px;color:#6B5B73;font-size:12px">Todas las fechas · incluye pagos parciales con saldo pendiente</p><p style="margin:0 0 18px"><a href="${escapeEmail(payments)}" style="display:inline-block;background:#48245E;color:#FFFFFF;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Ver servicios realizados</a></p>${unpaidRows ? table(unpaidRows) : empty("Estás al día: no hay atenciones pendientes de pago.")}</div>`
    + paragraph('<span style="font-size:12px;color:#6B5B73">El enlace abre Servicios realizados con el filtro «Pendientes de pago» para registrar los pagos que faltan. Si necesitas ingresar, el filtro se conserva.</span>')
    + `<p style="margin:20px 0 0;font-size:12px;color:#6B5B73">Datos al ${escapeEmail(localTime(new Date(now).toISOString()))}. Los totales del día corresponden a las atenciones de hoy; los pendientes incluyen todas las fechas.</p>`;
  const text = [
    `${brand} · Resumen de tu día\n${date}\n${preview}`,
    `Valor realizado: ${money(report.totals.valueCOP)}\nCobrado: ${money(report.totals.collectedCOP)}\nSaldo de las atenciones de hoy: ${money(report.totals.balanceCOP)}`,
    "ASÍ FUE TU DÍA\n" + (report.records.map(record => `${record.name}: ${serviceList(record.lines)} · ${money(recordTotals(state, record).total)}`).join("\n") || "Sin atenciones registradas."),
    `AGENDA DE MAÑANA · ${fullDate(report.tomorrow)}\n` + (report.appointments.map(appointment => `${localTime(appointment.start)} · ${appointment.name}: ${serviceList(appointment.lines)}`).join("\n") || "Sin citas confirmadas."),
    `PENDIENTES POR GESTIONAR AGENDAMIENTO · TODAS LAS FECHAS\n${report.checkout.length} ${checkoutCount}.\nVer todos los pendientes: ${manage}\n\n` + (report.checkout.map(appointment => `${fullDate(appointment.start)} ${localTime(appointment.start)} · ${appointment.name}: ${serviceList(appointment.lines)}`).join("\n") || "Sin citas listas para terminar la gestión."),
    `PENDIENTES DE PAGO · TODAS LAS FECHAS\n${report.unpaidRecords.length} ${unpaidCount}.\nVer servicios realizados: ${payments}\n\n` + (report.unpaidRecords.map(record => `${fullDate(record.date)} · ${record.name}: ${serviceList(record.lines)} · Saldo pendiente: ${money(recordTotals(state, record).balance)}`).join("\n") || "Sin atenciones pendientes de pago."),
    `Horarios de Colombia. Datos al ${localTime(new Date(now).toISOString())}.`,
  ].join("\n\n");
  return { subject: `Tu día en ${brand} · ${report.today}`, html: frame(brand, "Tu resumen diario", "Un vistazo a tu agenda.", preview, body), text };
}
