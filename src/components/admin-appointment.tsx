"use client";
import { useRef, useState } from "react";
import { DateTime } from "luxon";
import { Plus, Trash2, CalendarDays } from "lucide-react";
import {
  ZONE,
  type Appointment,
  type DataState,
} from "@/lib/model";
import { commandSchema } from "@/lib/validation";
import { money, duration } from "@/lib/format";
import { suggestedAppointmentStart } from "@/lib/calendar";
import { PAST_APPOINTMENT_MESSAGE } from "@/lib/appointment-time";
import { Dialog } from "./dialog";
import type { SaveCommand } from "./admin-types";
import { ServiceQuantityInput } from "./service-quantity-input";
import { catalogCategories, allowsMultiple, serviceUnit, validServiceQuantity } from "@/lib/catalog-rules";
import { withServiceQuantity } from "@/lib/service-quantity";
export function AppointmentForm({
  state,
  appointment,
  start,
  busy,
  onClose,
  onSave,
}: {
  state: DataState;
  appointment?: Appointment;
  start?: string;
  busy: boolean;
  onClose: () => void;
  onSave: SaveCommand;
}) {
  const now = DateTime.now().setZone(ZONE),
    initial = appointment
      ? DateTime.fromISO(appointment.start).setZone(ZONE)
      : start
        ? DateTime.fromISO(start).setZone(ZONE)
        : suggestedAppointmentStart(state.settings, now);
  const [key] = useState(() => appointment?.key || crypto.randomUUID()),
    saving = useRef(false);
  const [name, setName] = useState(appointment?.name || ""),
    [phone, setPhone] = useState(appointment?.phone || ""),
    [date, setDate] = useState(initial.toISODate()!),
    [time, setTime] = useState(initial.toFormat("HH:mm"));
  const [lines, setLines] = useState(
    (appointment?.lines || []).map((l) => ({
      serviceId: l.serviceId,
      employeeId: l.employeeId,
      quantity: l.quantity ?? 1,
    })),
  );
  const [global, setGlobal] = useState(false),
    [employeeId, setEmployee] = useState<string | null>(appointment?.lines[0]?.employeeId || null),
    [reason, setReason] = useState(appointment ? "" : "Agendamiento manual"),
    [error, setError] = useState("");
  const services = lines.map(
    (l) =>
      withServiceQuantity(appointment?.lines.find((old) => old.serviceId === l.serviceId) ||
      state.services.find((s) => s.id === l.serviceId)!, validServiceQuantity(appointment?.lines.find(old => old.serviceId === l.serviceId) || state.services.find(s => s.id === l.serviceId)!, l.quantity) ? l.quantity : 1),
  );
  const minutes = services.reduce((sum, s) => sum + s.durationMin, 0),
    total = services.reduce((sum, s) => sum + s.baseCOP, 0);
  return (
    <Dialog
      title={appointment ? "Editar agendamiento" : "Registrar agendamiento"}
      onClose={onClose}
      wide
      preventClose={busy}
    >
      <form
        className="appointment-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || saving.current) return;
          setError("");
          const proposed = DateTime.fromISO(date + "T" + time, { zone: ZONE });
          if (proposed.isValid && proposed.toMillis() < DateTime.now().toMillis()) {
            setError(PAST_APPOINTMENT_MESSAGE);
            return;
          }
          const command = {
            type: "appointment" as const,
            id: appointment?.id,
            key,
            name,
            phone,
            start: proposed.toISO(),
            lines,
            reason,
          };
          const parsed = commandSchema.safeParse({
            revision: state.revision,
            command,
          });
          if (!parsed.success) {
            setError(
              "Revisa el nombre, el teléfono con indicativo, los servicios y la nota (mínimo 3 caracteres).",
            );
            return;
          }
          saving.current = true;
          try {
            if (await onSave(parsed.data.command)) onClose();
          } finally {
            saving.current = false;
          }
        }}
      >
        <fieldset disabled={busy}>
          <div className="form-grid">
            <label className="field">
              Nombre de la cliente
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label className="field">
              WhatsApp
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                placeholder="+57…"
                maxLength={30}
                required
              />
            </label>
            <label className="field">
              Fecha
              <input
                type="date"
                value={date}
                aria-describedby="appointment-past-help"
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>
            <label className="field">
              Hora de inicio
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                step={60}
                aria-describedby="appointment-past-help"
                required
              />
            </label>
          </div>
          <p className="muted" id="appointment-past-help">
            {PAST_APPOINTMENT_MESSAGE}
          </p>
          <div className="appointment-service-heading">
            <h3>Servicios de la cita</h3>
            <span>
              {duration(minutes)} · {money(total)}
            </span>
          </div>
          <label className="field">
            Añadir servicio
            <select
              value=""
              onChange={(e) => {
                const service = state.services.find(
                  (s) => s.id === e.target.value,
                );
                if (!service) return;
                setLines((current) => [
                  ...current.filter(
                    (l) =>
                      allowsMultiple(state, service.category) ||
                      state.services.find((s) => s.id === l.serviceId)
                        ?.category !== service.category,
                  ),
                  {
                    serviceId: service.id,
                    employeeId: global ? employeeId : null,
                    quantity: 1,
                  },
                ]);
              }}
            >
              <option value="">Selecciona un servicio…</option>
              {catalogCategories(state).map(({ name: category }) => (
                <optgroup key={category} label={category}>
                  {state.services
                    .filter(
                      (s) =>
                        s.category === category &&
                        s.active &&
                        !lines.some((l) => l.serviceId === s.id),
                    )
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} · {money(s.baseCOP)} ·{" "}
                        {duration(s.durationMin)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="switch-label assignment-switch">
            <input
              type="checkbox"
              checked={global}
              onChange={(e) => {
                setGlobal(e.target.checked);
                if (e.target.checked)
                  setLines(lines.map((l) => ({ ...l, employeeId })));
              }}
            />
            Asignar una misma empleada a toda la cita
          </label>
          {global && (
            <label className="field">
              Empleada de toda la cita
              <select
                value={employeeId || ""}
                onChange={(e) => {
                  const id = e.target.value || null;
                  setEmployee(id);
                  setLines(lines.map((l) => ({ ...l, employeeId: id })));
                }}
              >
                <option value="">Sin asignar</option>
                {state.employees
                  .filter((e) => e.active)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <div className="appointment-lines">
            {lines.map((line, index) => {
              const s = services[index],
                from = DateTime.fromISO(date + "T" + time, { zone: ZONE }).plus(
                  {
                    minutes: services
                      .slice(0, index)
                      .reduce((n, s) => n + s.durationMin, 0),
                  },
                );
              return (
                <article key={line.serviceId} className="appointment-line">
                  <div>
                    <strong>{s.category}</strong>
                    <small>
                      {s.name !== s.category && s.name + " · "}
                      {from.toFormat("HH:mm")} –{" "}
                      {from.plus({ minutes: s.durationMin }).toFormat("HH:mm")}{" "}
                      · {money(s.baseCOP)}
                    </small>
                    {serviceUnit(s) && <ServiceQuantityInput unit={serviceUnit(s)!} value={line.quantity} onChange={quantity => setLines(lines.map((l,i) => i === index ? {...l,quantity} : l))} />}
                  </div>
                  {!global && (
                    <label className="field">
                      Empleada
                      <select
                        aria-label={"Empleada de " + s.category + " " + s.name}
                        value={line.employeeId || ""}
                        onChange={(e) =>
                          setLines(
                            lines.map((l, i) =>
                              i === index
                                ? { ...l, employeeId: e.target.value || null }
                                : l,
                            ),
                          )
                        }
                      >
                        <option value="">Sin asignar</option>
                        {state.employees
                          .filter((e) => e.active || e.id === line.employeeId)
                          .map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.name}
                              {!e.active && " (inactiva)"}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={"Quitar " + s.category + " " + s.name}
                    onClick={() =>
                      setLines(lines.filter((_, i) => i !== index))
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              );
            })}
          </div>
          {!lines.length && (
            <p className="empty-inline">
              Añade los servicios para calcular la duración y el valor base.
            </p>
          )}
          <p className="notice appointment-note">
            <CalendarDays size={18} />
            Puedes elegir cualquier hora, incluso en días sin atención. La cita
            ocupará cupo y se sincronizará con Google Calendar. Se respetan los
            bloqueos y la disponibilidad del equipo.
          </p>
          <label className="field">
            {appointment ? "Motivo del cambio" : "Nota del agendamiento"}
            <input
              value={reason}
              minLength={3}
              maxLength={300}
              required
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          <div className="modal-actions wrap">
            <button
              type="button"
              className="button secondary"
              onClick={onClose}
            >
              Volver
            </button>
            <button className="button" disabled={busy || !lines.length}>
              {busy
                ? "Guardando…"
                : appointment
                  ? "Guardar agendamiento"
                  : "Registrar agendamiento"}
              <Plus size={16} />
            </button>
          </div>
        </fieldset>
      </form>
    </Dialog>
  );
}
