"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CalendarClock, Check, CreditCard, Users } from "lucide-react";
import type { Appointment, DataState, ServiceRecord } from "@/lib/model";
import { appointmentHasStarted, FUTURE_CHECKOUT_MESSAGE } from "@/lib/appointment-checkout";
import { recordTotals } from "@/lib/finance";
import { localDate, localTime, money } from "@/lib/format";
import type { SaveCommand } from "./admin-types";
import { Dialog } from "./dialog";
import styles from "./admin-actions.module.css";

export function AppointmentActions({ appointment, now, busy, connected, onAssign, onCheckout, onReschedule, onDetails }: {
  appointment: Appointment;
  now: number;
  busy: boolean;
  connected: boolean;
  onAssign: () => void;
  onCheckout: () => void;
  onReschedule: () => void;
  onDetails: () => void;
}) {
  const helpId = useId();
  const confirmed = appointment.status === "confirmed";
  const started = appointmentHasStarted(appointment, now);
  return <div className={styles.actions} role="group" aria-label={"Acciones de la cita de " + appointment.name}>
    {confirmed && <>
      <button type="button" className="button secondary" disabled={busy || !connected} onClick={onAssign}>
        <Users size={16} /> Asignar turno
      </button>
      <button type="button" className="button" disabled={busy || !connected || !started}
        aria-describedby={!started ? helpId : undefined} onClick={onCheckout}>
        <CreditCard size={16} /> Confirmar pago
      </button>
      <button type="button" className="button secondary" disabled={busy || !connected} onClick={onReschedule}>
        <CalendarClock size={16} /> Reagendar
      </button>
      {!started && <p id={helpId} className={styles.help}>{FUTURE_CHECKOUT_MESSAGE}</p>}
    </>}
    <button type="button" className={"text-button " + styles.details} disabled={busy} onClick={onDetails}>
      Ver detalles
    </button>
  </div>;
}

export function GlobalAssignment({ appointment, state, save, busy }: AssignmentProps) {
  return <label className="field">Asignar toda la cita
    <select disabled={busy || appointment.status !== "confirmed"} value="choose"
      onChange={event => void save({ type: "assign-all", appointmentId: appointment.id, employeeId: event.target.value || null })}>
      <option value="choose" disabled>Selecciona una empleada para todos los servicios…</option>
      <option value="">Sin asignar en todos los servicios</option>
      {state.employees.filter(employee => employee.active).map(employee => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
    </select>
  </label>;
}

type AssignmentProps = { appointment: Appointment; state: DataState; save: SaveCommand; busy: boolean };

export function ServiceAssignment({ appointment, line, state, save, busy }: AssignmentProps & { line: Appointment["lines"][number] }) {
  return <select aria-label={"Asignar empleado a " + line.category + " " + line.name}
    disabled={busy || appointment.status !== "confirmed"} value={line.employeeId || ""}
    onChange={event => void save({ type: "assign", appointmentId: appointment.id, lineId: line.id, employeeId: event.target.value || null })}>
    <option value="">Sin asignar</option>
    {state.employees.filter(employee => employee.active || employee.id === line.employeeId).map(employee =>
      <option key={employee.id} value={employee.id}>{employee.name}{!employee.active ? " (inactivo)" : ""}</option>)}
  </select>;
}

export function AssignmentDialog({ appointment, state, save, busy, onClose }: AssignmentProps & { onClose: () => void }) {
  return <Dialog title="Asignar turno" onClose={onClose} preventClose={busy}>
    <p className={styles.customer}><strong>{appointment.name}</strong><span>{localDate(appointment.start)} · {localTime(appointment.start)}</span></p>
    <p className={styles.explanation}>La asignación se guarda al seleccionar una empleada. Puedes asignar toda la cita o elegir una por servicio.</p>
    <div className={styles.assignment}>
      <GlobalAssignment appointment={appointment} state={state} save={save} busy={busy} />
      {appointment.lines.map(line => <label className="field" key={line.id}>
        {line.category}{line.category !== line.name ? " · " + line.name : ""}
        <ServiceAssignment appointment={appointment} line={line} state={state} save={save} busy={busy} />
      </label>)}
    </div>
    <div className="modal-actions"><button type="button" className="button" disabled={busy} onClick={onClose}><Check size={16} /> Listo</button></div>
  </Dialog>;
}

export function RecordPaymentDialog({ record, state, save, busy, onClose }: {
  record: ServiceRecord; state: DataState; save: SaveCommand; busy: boolean; onClose: () => void;
}) {
  const totals = recordTotals(state, record);
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [key] = useState(() => crypto.randomUUID());
  const submitting = useRef(false);
  // A failed response can still have committed. Reuse the exact attempted amount/key.
  const [attempted, setAttempted] = useState<number | null>(null);
  const amountInput = useRef<HTMLInputElement>(null);
  const helpId = useId(), errorId = useId();
  const amountCOP = Number(amount);
  const eligible = record.status === "active" && totals.balance > 0;
  useEffect(() => { amountInput.current?.focus(); }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || submitting.current) return;
    setError("");
    const replay = attempted === amountCOP;
    if (!Number.isSafeInteger(amountCOP) || amountCOP <= 0 || amountCOP > 1_000_000_000 ||
      (!replay && (!eligible || amountCOP > totals.balance || amountCOP + record.collectedCOP > 1_000_000_000))) {
      setError("Ingresa un pago entero mayor que cero que no supere el saldo pendiente ni el límite acumulado.");
      amountInput.current?.focus();
      return;
    }
    submitting.current = true;
    setAttempted(amountCOP);
    try {
      if (await save({ type: "collect", recordId: record.id, key, amountCOP })) onClose();
    } finally {
      submitting.current = false;
    }
  }

  return <Dialog title="Registrar pago" onClose={onClose} preventClose={busy}>
    <form onSubmit={submit} noValidate aria-busy={busy}>
      <p className={styles.customer}><strong>{record.name}</strong><span>{record.date.split("-").reverse().join("/")}</span></p>
      <dl className={styles.paymentTotals}>
        <div><dt>Total a cobrar</dt><dd>{money(totals.total)}</dd></div>
        <div><dt>Recibido</dt><dd>{money(totals.paid)}</dd></div>
        <div><dt>Saldo pendiente</dt><dd>{money(totals.balance)}</dd></div>
      </dl>
      <fieldset disabled={busy} className={styles.fields}>
        <legend className="sr-only">Pago nuevo recibido</legend>
        <label className="field">Pago nuevo recibido (COP)
          <input ref={amountInput} name="amountCOP" type="number" inputMode="numeric" min={1}
            max={Math.min(totals.balance, 1_000_000_000 - record.collectedCOP)} step={1} required value={amount}
            aria-invalid={!!error || undefined} aria-describedby={helpId + (error ? " " + errorId : "")}
            onChange={event => { setAmount(event.target.value); setError(""); }} />
        </label>
        <p id={helpId} className={styles.explanation}>Escribe solo el dinero que acabas de recibir. Se sumará a los pagos anteriores; los abonos verificados ya están incluidos.</p>
        <button type="button" className={"button secondary " + styles.fullBalance} disabled={!eligible}
          onClick={() => { setAmount(String(totals.balance)); setError(""); amountInput.current?.focus(); }}>
          Completar saldo · {money(totals.balance)}
        </button>
        {error && <p id={errorId} className="error-message" role="alert">{error}</p>}
        <p className={styles.remaining} aria-live="polite">Saldo después del pago <strong>{money(Math.max(0, totals.balance - (Number.isFinite(amountCOP) && amountCOP > 0 ? amountCOP : 0)))}</strong></p>
      </fieldset>
      <div className={"modal-actions " + styles.paymentButtons}>
        <button type="button" className="button secondary" disabled={busy} onClick={onClose}>Volver</button>
        <button type="submit" className="button" disabled={busy || (!eligible && attempted === null)}>
          <CreditCard size={16} /> {busy ? "Guardando…" : "Guardar pago recibido"}
        </button>
      </div>
    </form>
  </Dialog>;
}
