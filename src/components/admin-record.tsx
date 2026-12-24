"use client";
import { useEffect, useId, useRef, useState } from "react";
import { DateTime } from "luxon";
import { ArrowLeft, ArrowRight, Check, Plus, Trash2, AlertCircle } from "lucide-react";
import { Dialog } from "./dialog";
import { RecordSection } from "./record-section";
import type { SaveCommand } from "./admin-types";
import type { Appointment, DataState, ServiceRecord } from "@/lib/model";
import { ZONE } from "@/lib/model";
import { verifiedDeposits } from "@/lib/finance";
import { money } from "@/lib/format";
import { ServiceQuantityInput } from "./service-quantity-input";
import { catalogCategories, allowsMultiple, serviceUnit, validServiceQuantity } from "@/lib/catalog-rules";
import { quantityName } from "@/lib/service-quantity";
import actionStyles from "./admin-actions.module.css";
import {
  firstRecordIssue, validateRecordBlock,
  type RecordBlock, type RecordFormIssue,
} from "@/lib/record-form";

export function RecordDialog({
  state, appointment, existing, onClose, onSave, busy,
}: {
  state: DataState;
  appointment?: Appointment;
  existing?: ServiceRecord;
  onClose: () => void;
  onSave: SaveCommand;
  busy: boolean;
}) {
  const checkout = !!appointment && !existing;
  const initialDate = existing?.date || (appointment
    ? DateTime.fromISO(appointment.start).setZone(ZONE).toISODate()
    : DateTime.now().setZone(ZONE).toISODate()) || "";
  const [active, setActive] = useState<RecordBlock>(() => checkout && !validateRecordBlock(1, {
    name: appointment!.name, phone: appointment!.phone, date: initialDate,
    lines: [], collectedCOP: 0, reason: "Servicio realizado",
  }) ? 2 : 1);
  const [serviceIndex, setServiceIndex] = useState(0), [adding, setAdding] = useState(false);
  const [issue, setIssue] = useState<RecordFormIssue | null>(null);
  const form = useRef<HTMLFormElement>(null), saving = useRef(false), issueId = useId();
  const [name, setName] = useState(existing?.name || appointment?.name || ""),
    [phone, setPhone] = useState(existing?.phone || appointment?.phone || ""),
    [date, setDate] = useState(initialDate),
    [paid, setPaid] = useState(existing?.collectedCOP || 0),
    [reason, setReason] = useState(existing ? "" : "Servicio realizado");
  const [lines, setLines] = useState(
    (existing?.lines || appointment?.lines || []).map((l) => ({
      serviceId: l.serviceId,
      employeeId: l.employeeId,
      extraCOP: "extraCOP" in l ? Number(l.extraCOP) : 0,
      baseCOP: l.baseCOP,
      quantity: l.quantity ?? 1,
      unitBaseCOP: l.baseCOP / (l.quantity ?? 1),
    })),
  );
  const deposit = verifiedDeposits(
      state,
      existing?.appointmentId || appointment?.id || null,
      existing?.id || null,
    ),
    total = lines.reduce((sum, l) => sum + l.baseCOP + l.extraCOP, 0),
    balance = Math.max(0, total - deposit - paid);
  const draft = { name, phone, date, lines: lines.map(({ unitBaseCOP, ...line }) => { void unitBaseCOP; return line; }), collectedCOP: paid, reason };
  const clientReady = !validateRecordBlock(1, draft);
  const servicesReady = !validateRecordBlock(2, draft) && !quantityIssue();

  useEffect(() => {
    const panel = form.current?.querySelector('[data-record-panel="' + active + '"]');
    (panel?.querySelector<HTMLElement>('.record-service-card:not([inert]) select') || panel?.querySelector<HTMLElement>('input, select'))?.focus();
  }, [active, serviceIndex]);
  useEffect(() => {
    if (issue) {
      const control = form.current?.elements.namedItem(issue.field);
      if (control instanceof HTMLElement) control.focus();
    }
  }, [issue]);

  function fieldError(field: string) {
    const invalid = issue?.field === field;
    return {
      "aria-invalid": invalid || undefined,
      "aria-describedby": invalid ? issueId : undefined,
    };
  }
  function showIssue(error: RecordFormIssue) {
    setActive(error.section);
    const index = /^line-(\d+)-/.exec(error.field);
    if (index) { setServiceIndex(Number(index[1])); setAdding(false); }
    if (error.field === "servicePicker") setAdding(true);
    setIssue({ ...error });
  }
  function open(section: RecordBlock) {
    if (busy || saving.current) return;
    if (section > active) {
      for (const block of [1, 2] as const) {
        if (block >= section) break;
        const error = validateRecordBlock(block, draft) || (block === 2 ? quantityIssue() : null);
        if (error) { showIssue(error); return; }
      }
    }
    setIssue(null);
    setActive(section);
  }
  function add(id: string) {
    const service = state.services.find((s) => s.id === id);
    if (!service || lines.some((l) => l.serviceId === id)) return;
    const keep = allowsMultiple(state, service.category)
      ? lines
      : lines.filter((l) =>
          state.services.find((s) => s.id === l.serviceId)?.category !== service.category,
        );
    setServiceIndex(keep.length);
    setAdding(false);
    setLines([...keep, {
      serviceId: id, employeeId: null, extraCOP: 0, baseCOP: service.baseCOP,
      quantity: 1, unitBaseCOP: service.baseCOP,
    }]);
    setIssue(null);
  }
  function changeLine(index: number, change: { employeeId?: string | null; extraCOP?: number; quantity?: number }) {
    setLines((current) => current.map((line, i) => i === index ? { ...line, ...change, ...(change.quantity !== undefined ? { baseCOP: line.unitBaseCOP * (validServiceQuantity(lineService(line)!, change.quantity) ? change.quantity : 1) } : {}) } : line));
    setIssue(null);
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || saving.current) return;
    if (active < 3) { open((active + 1) as RecordBlock); return; }
    const error = firstRecordIssue(draft) || quantityIssue();
    if (error) { showIssue(error); return; }
    saving.current = true;
    try {
      if (await onSave({
        type: "record",
        record: {
          id: existing?.id,
          appointmentId: existing?.appointmentId || appointment?.id || null,
          name, phone, date, collectedCOP: paid,
          lines: draft.lines.map(({ baseCOP, ...line }) => {
            void baseCOP;
            return line;
          }),
          reason,
        },
      })) onClose();
    } finally {
      saving.current = false;
    }
  }
  function quantityIssue(): RecordFormIssue | null {
    const index = lines.findIndex(line => { const service = lineService(line); return !service || !validServiceQuantity(service, line.quantity); });
    if (index < 0) return null;
    const unit = serviceUnit(lineService(lines[index])!);
    return { section: 2, field: "line-" + index + "-quantity", message: unit ? "Ingresa una cantidad entera entre 1 y " + unit.max + " " + unit.plural + "." : "Este servicio no admite cantidades." };
  }
  function lineService(line: { serviceId: string }) {
    return existing?.lines.find(l => l.serviceId === line.serviceId) || appointment?.lines.find(l => l.serviceId === line.serviceId) || state.services.find(s => s.id === line.serviceId);
  }
  function blockError(section: RecordBlock) {
    return issue?.section === section ? (
      <p id={issueId} className="error-message record-validation" role="alert">
        <AlertCircle size={17} /> {issue.message}
      </p>
    ) : null;
  }
  const categories = [...new Set(lines.map((line) =>
    state.services.find((s) => s.id === line.serviceId)?.category || "Servicio",
  ))];
  return (
    <Dialog
      title={existing ? "Editar valores del registro" : checkout ? "Terminar gestión de la cita" : "Registrar servicios realizados"}
      onClose={onClose}
      preventClose={busy}
      wide
    >
      <form ref={form} onSubmit={submit} noValidate className="record-form record-wizard" aria-busy={busy}>
        {checkout && <p className={actionStyles.checkoutNote}>Revisa los servicios y extras y continúa al cobro. Al guardar, la cita quedará como atendida. Puedes registrar un pago parcial y cobrar el saldo después.</p>}
        <aside className="record-live-summary" aria-label="Resumen del registro"><span className="eyebrow">TU REGISTRO</span><h3>{name || "Nueva cliente"}</h3><p>{date.split("-").reverse().join("/")}</p>{!lines.length && <p>Aún no has añadido servicios.</p>}<ol>{lines.map((line, i) => { const service = state.services.find(s => s.id === line.serviceId); return <li key={line.serviceId}><button type="button" disabled={busy} aria-current={active === 2 && i === serviceIndex ? "step" : undefined} onClick={() => { open(2); setServiceIndex(i); setAdding(false); }}><span>{i + 1}. {service?.category}<small>{service && service.name !== service.category && quantityName(service,line.quantity)}</small></span><strong>{money(line.baseCOP + line.extraCOP)}</strong></button></li>; })}</ol><dl><div><dt>Total</dt><dd>{money(total)}</dd></div><div><dt>Abonos</dt><dd>{money(deposit)}</dd></div><div><dt>Saldo</dt><dd>{money(balance)}</dd></div></dl></aside>
        <fieldset className="record-form-fields" disabled={busy}>
          <legend className="sr-only">Datos del registro</legend>
          <RecordSection
            step={1} title="Clienta" active={active === 1}
            complete={clientReady} disabled={busy} onOpen={() => open(1)}
            summary={name ? name + (date ? " · " + date.split("-").reverse().join("/") : "") : "Nombre, WhatsApp y fecha"}
          >
            <div className="form-grid three record-client-fields">
              <label className="field">
                Nombre
                <input
                  name="name" required minLength={2} maxLength={100}
                  autoComplete="name" value={name}
                  onChange={(e) => { setName(e.target.value); setIssue(null); }}
                  {...fieldError("name")}
                />
              </label>
              <label className="field">
                WhatsApp
                <input
                  name="phone" type="tel" required autoComplete="tel"
                  value={phone} placeholder="+57…" maxLength={30}
                  onChange={(e) => { setPhone(e.target.value); setIssue(null); }}
                  {...fieldError("phone")}
                />
              </label>
              <label className="field">
                Fecha del servicio
                <input
                  name="date" type="date" required value={date}
                  onChange={(e) => { setDate(e.target.value); setIssue(null); }}
                  {...fieldError("date")}
                />
              </label>
            </div>
            {blockError(1)}
            <div className="record-block-actions">
              <button type="button" className="button" onClick={() => open(2)}>
                Elegir servicios <ArrowRight size={16} />
              </button>
            </div>
          </RecordSection>

          <RecordSection
            step={2} title="Servicios y extras" active={active === 2}
            complete={servicesReady} disabled={busy} onOpen={() => open(2)}
            summary={lines.length
              ? lines.length + (lines.length === 1 ? " servicio · " : " servicios · ") + categories.join(", ")
              : "Selecciona los servicios y sus extras"}
          >
            {(!lines.length || adding) && <label className="field record-add-service">
              Añadir servicio
              <select
                name="servicePicker" value="" onChange={(e) => add(e.target.value)}
                {...fieldError("servicePicker")}
              >
                <option value="">Selecciona un servicio…</option>
                {catalogCategories(state).map(({ name: category }) => {
                  const options = state.services.filter((s) => s.active && s.category === category);
                  return options.length > 0 && (
                    <optgroup key={category} label={category}>
                      {options.map((s) => (
                        <option key={s.id} value={s.id} disabled={lines.some((l) => l.serviceId === s.id)}>
                          {s.name} · {money(s.baseCOP)}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
            </label>}
            {!lines.length && (
              <p className="record-empty">Añade un servicio para indicar quién lo realizó y su valor extra.</p>
            )}
            {lines.length > 0 && <div className="record-card-progress" aria-live="polite">Servicio {serviceIndex + 1} de {lines.length}</div>}
            <div className="record-carousel-window"><div className="record-carousel-track" style={{ transform: `translateX(-${serviceIndex * 100}%)` }}>
              {lines.map((line, index) => {
                const service = lineService(line);
                const label = service
                  ? service.category + (service.category === service.name ? "" : " · " + quantityName(service,line.quantity))
                  : "Servicio";
                return (
                  <article className="record-service-card" key={line.serviceId} inert={index !== serviceIndex} aria-hidden={index !== serviceIndex}>
                    <div className="record-service-card-heading">
                      <div>
                        <h4>{service?.category || "Servicio"}</h4>
                        {service && service.name !== service.category && <span>{quantityName(service,line.quantity)}</span>}
                      </div>
                      <button
                        className="icon-button" type="button" aria-label={"Quitar " + label}
                        onClick={() => { setLines(lines.filter((_, i) => i !== index)); setServiceIndex(Math.max(0, Math.min(index, lines.length - 2))); setIssue(null); }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    {service && serviceUnit(service) && <ServiceQuantityInput unit={serviceUnit(service)!} name={"line-" + index + "-quantity"} value={line.quantity} onChange={quantity => changeLine(index,{quantity})} />}
                    <div className="record-service-inputs">
                      <label className="field">
                        Empleado
                        <select
                          name={"line-" + index + "-employeeId"}
                          aria-label={"Empleado de " + label}
                          value={line.employeeId || ""}
                          onChange={(e) => changeLine(index, { employeeId: e.target.value || null })}
                          {...fieldError("line-" + index + "-employeeId")}
                        >
                          <option value="">Sin asignar</option>
                          {state.employees.filter((e) => e.active || e.id === line.employeeId).map((e) => (
                            <option key={e.id} value={e.id}>{e.name}{!e.active ? " (inactivo)" : ""}</option>
                          ))}
                        </select>
                      </label>
                      <label className="field">
                        Extra (COP)
                        <input
                          name={"line-" + index + "-extraCOP"}
                          aria-label={"Extra de " + label}
                          type="number" min={0} max={1000000000} step={1} inputMode="numeric"
                          value={line.extraCOP}
                          onChange={(e) => changeLine(index, { extraCOP: Number(e.target.value) })}
                          {...fieldError("line-" + index + "-extraCOP")}
                        />
                      </label>
                    </div>
                    <dl className="record-line-prices">
                      <div><dt>Base</dt><dd>{money(line.baseCOP)}</dd></div>
                      <div><dt>Extra</dt><dd>{money(line.extraCOP)}</dd></div>
                      <div><dt>Total a cobrar</dt><dd>{money(line.baseCOP + line.extraCOP)}</dd></div>
                    </dl>
                  </article>
                );
              })}
            </div></div>
            {lines.length > 0 && <div className="record-card-navigation"><button type="button" className="button secondary" disabled={serviceIndex === 0} onClick={() => { setServiceIndex(serviceIndex - 1); setIssue(null); }}><ArrowLeft size={16} /> Anterior</button>{serviceIndex < lines.length - 1 ? <button type="button" className="button" onClick={() => { const error = validateRecordBlock(2, draft); if (error && error.field.startsWith("line-" + serviceIndex + "-")) { showIssue(error); return; } setServiceIndex(serviceIndex + 1); setIssue(null); }}>Siguiente <ArrowRight size={16} /></button> : <button type="button" className="button secondary" onClick={() => { setAdding(true); setIssue(null); requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[name="servicePicker"]')?.focus()); }}><Plus size={16} /> Añadir otro servicio</button>}</div>}
            {blockError(2)}
            {lines.length > 0 && (
              <p className="record-section-total">Total a cobrar <strong>{money(total)}</strong></p>
            )}
            <div className="record-block-actions">
              <button type="button" className="text-button" onClick={() => open(1)}>
                <ArrowLeft size={15} /> Clienta
              </button>
              <button type="button" className="button" onClick={() => open(3)} disabled={lines.length > 0 && serviceIndex < lines.length - 1}>
                Revisar cobro <ArrowRight size={16} />
              </button>
            </div>
          </RecordSection>

          <RecordSection
            step={3} title="Cobro" active={active === 3} disabled={busy} onOpen={() => open(3)}
            summary={lines.length ? "Total " + money(total) + " · Saldo " + money(balance) : "Total, abonos y pago recibido"}
          >
            <p className="record-charge-note">
              Extra: recargo sobre el costo base de cada servicio.
            </p>
            <ul className="record-charge-services">
              {lines.map((line) => {
                const service = lineService(line);
                return (
                  <li key={line.serviceId}>
                    <h4>
                      {service?.category || "Servicio"}
                      {service && service.name !== service.category && <span>{quantityName(service,line.quantity)}</span>}
                    </h4>
                    <dl className="record-line-prices">
                      <div><dt>Costo base</dt><dd>{money(line.baseCOP)}</dd></div>
                      <div><dt>Extra</dt><dd>{money(line.extraCOP)}</dd></div>
                      <div><dt>Total</dt><dd>{money(line.baseCOP + line.extraCOP)}</dd></div>
                    </dl>
                  </li>
                );
              })}
            </ul>
            <dl className="record-charge-breakdown">
              <div className="record-charge-total"><dt>Total a cobrar</dt><dd>{money(total)}</dd></div>
              <div><dt>Abonos verificados</dt><dd>{money(deposit)}</dd></div>
            </dl>
            <label className="field record-collected">
              Pago adicional recibido (COP)
              <input
                name="collectedCOP" type="number" min={0} max={1000000000}
                step={1} inputMode="numeric" value={paid}
                onChange={(e) => { setPaid(Number(e.target.value)); setIssue(null); }}
                {...fieldError("collectedCOP")}
              />
            </label>
            {checkout && <p className="record-charge-note">Ingresa solo el pago recibido durante la atención; los abonos verificados ya se descontaron. Si no recibiste dinero adicional, deja 0.</p>}
            <button
              type="button" className="text-button record-full-payment"
              onClick={() => { setPaid(Math.max(0, total - deposit)); setIssue(null); }}
            >
              <Check size={14} /> Registrar saldo completo recibido
            </button>
            <div className="record-balance" aria-live="polite">
              <span>Saldo pendiente</span><strong>{money(balance)}</strong>
              {deposit + paid > total && <small>A favor: {money(deposit + paid - total)}</small>}
            </div>
            <label className="field">
              {existing ? "Motivo de la corrección" : "Nota del registro"}
              <input
                name="reason" required minLength={3} maxLength={300} value={reason}
                onChange={(e) => { setReason(e.target.value); setIssue(null); }}
                placeholder={existing ? "Explica el cambio realizado" : "Servicio realizado"}
                {...fieldError("reason")}
              />
            </label>
            {blockError(3)}
            <div className="record-block-actions">
              <button type="button" className="text-button" onClick={() => open(2)}>
                <ArrowLeft size={15} /> Servicios
              </button>
              <button className="button" type="submit" disabled={busy}>
                {busy ? "Guardando…" : existing ? "Guardar corrección" : checkout ? "Guardar servicio y pago" : "Registrar servicios"}
                {!busy && <Plus size={16} />}
              </button>
            </div>
          </RecordSection>
          <div className="record-form-footer">
            <button type="button" className="text-button" onClick={onClose}>Cancelar</button>
          </div>
        </fieldset>
      </form>
    </Dialog>
  );
}
