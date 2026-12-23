"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { DateTime } from "luxon";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CalendarDays,
  Upload,
  AlertCircle,
} from "lucide-react";
import { Brand } from "./brand";
import { ServicePicker } from "./service-picker";
import { duration, priceRange, localDate, localTime } from "@/lib/format";
import { ZONE, type PublicInfo } from "@/lib/model";
import { withServiceQuantity } from "@/lib/service-quantity";
import { serviceUnit, validServiceQuantity } from "@/lib/catalog-rules";
import { nationalPhone, colombianPhone } from "@/lib/phone";
import { emailSchema } from "@/lib/validation";
type Confirmation = { id: string; start: string; end: string; status: string };
export function Booking({ info }: { info: PublicInfo }) {
  const contactFormId = useId();
  const [step, setStep] = useState(1),
    [selected, setSelected] = useState<string[]>([]),
    [date, setDate] = useState(""),
    [start, setStart] = useState(""),
    [slots, setSlots] = useState<string[]>([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [confirmed, setConfirmed] = useState<Confirmation | null>(null);
  const [name, setName] = useState(""),
    [quantities, setQuantities] = useState<Record<string, number>>({}),
    [phone, setPhone] = useState(""),
    [email, setEmail] = useState(""),
    [emailError, setEmailError] = useState(""),
    [hasDeposit, setHasDeposit] = useState(false),
    [deposit, setDeposit] = useState(""),
    [receipt, setReceipt] = useState<File | null>(null),
    [consent, setConsent] = useState(false);
  const [now] = useState(() => DateTime.now().setZone(ZONE)),
    [month, setMonth] = useState(() =>
      now.plus({ hours: info.leadHours }).startOf("month"),
    ),
    [key] = useState(() => crypto.randomUUID());
  const heading = useRef<HTMLHeadingElement>(null),
    emailInput = useRef<HTMLInputElement>(null),
    requestId = useRef(0),
    services = selected
      .map((id) => info.services.find((s) => s.id === id)!)
      .filter(Boolean)
      .map(s => withServiceQuantity(s, validServiceQuantity(s, quantities[s.id] ?? 1) ? (quantities[s.id] ?? 1) : 1)),
    base = services.reduce((sum, s) => sum + s.baseCOP, 0),
    minutes = services.reduce((sum, s) => sum + s.durationMin, 0);
  const invalidQuantities = selected.some(id => { const service = info.services.find(s => s.id === id); return !service || !validServiceQuantity(service, quantities[id] ?? 1); });
  const selectedQuantities = Object.fromEntries(selected.filter(id => serviceUnit(info.services.find(s => s.id === id)!)).map(id => [id, quantities[id] ?? 1]));
  const firstDay = now.plus({ hours: info.leadHours }).startOf("day"),
    lastDay = now.plus({ days: info.horizonDays }).startOf("day"),
    calendarStart = month.startOf("week"),
    days = Array.from({ length: 42 }, (_, i) =>
      calendarStart.plus({ days: i }),
    );
  useEffect(() => {
    heading.current?.focus();
  }, [step]);
  async function chooseDate(value: string) {
    setDate(value);
    setStart("");
    setSlots([]);
    setLoading(true);
    setError("");
    const id = ++requestId.current;
    try {
      const response = await fetch(
          "/api/slots?" +
            new URLSearchParams({ date: value, services: selected.join(","), quantities: JSON.stringify(selectedQuantities) }),
          { cache: "no-store" },
        ),
        data = await response.json();
      if (id !== requestId.current) return;
      if (!response.ok)
        throw new Error(
          data.error?.message || "No fue posible cargar los horarios.",
        );
      setSlots(data.slots);
    } catch (error) {
      if (id === requestId.current) setError((error as Error).message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }
  function go(value: number) {
    setError("");
    setStep(value);
    if (value === 2 && selected.length && !date)
      void chooseDate(firstDay.toISODate()!);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const parsedEmail = emailSchema.safeParse(email);
    if (!parsedEmail.success) {
      setEmailError(parsedEmail.error.issues[0].message);
      emailInput.current?.focus();
      return;
    }
    setEmailError("");
    if (!colombianPhone(phone)) {
      setError("Escribe los 10 dígitos de tu número de WhatsApp, sin indicativo de país.");
      return;
    }
    setBusy(true);
    try {
      const data = new FormData();
      data.set(
        "data",
        JSON.stringify({
          key,
          name,
          phone: colombianPhone(phone),
          email: parsedEmail.data,
          services: selected,
          quantities: selectedQuantities,
          start,
          depositCOP: hasDeposit ? Number(deposit) : 0,
          consent,
        }),
      );
      if (hasDeposit && receipt) data.set("receipt", receipt);
      const response = await fetch("/api/bookings", {
          method: "POST",
          body: data,
        }),
        result = await response.json();
      if (!response.ok) {
        const fieldError = result.error?.fields?.find((field: { field: string; message: string }) => field.field === "email");
        if (fieldError) {
          setEmailError(fieldError.message);
          emailInput.current?.focus();
          return;
        }
        throw new Error(
          result.error?.message || "No pudimos confirmar tu reserva.",
        );
      }
      setConfirmed(result);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="public-page">
      {info.demo && (
        <div className="demo-banner">
          Demostración local · Datos de prueba, sin conexión a Google
        </div>
      )}
      <header className="public-header">
        <Brand name={info.name} />
        <Link href="/admin" className="admin-link">
          Administración <ArrowRight size={15} />
        </Link>
      </header>
      <main className="public-main">
        <div className="public-intro">
          <h1>Reserva tu cita</h1>
          <p>Elige tus servicios, el día y la hora.</p>
        </div>
        {confirmed ? (
          <section className="confirmation panel">
            <span className="success-seal">
              <CheckCheck size={34} strokeWidth={1.4} />
            </span>
            <h2>Tu cita quedó agendada.</h2>
            <div className="confirmation-date">
              <CalendarDays size={21} />
              <strong>{localDate(confirmed.start)}</strong>
              <span>
                {localTime(confirmed.start)} – {localTime(confirmed.end)}
              </span>
            </div>
            <div className="confirmation-services">
              {services.map((s) => (
                <p key={s.id}>
                  <span>
                    {s.category} · {s.name}
                  </span>
                  <strong>{priceRange(s.baseCOP)}</strong>
                </p>
              ))}
            </div>
            <small>Referencia: {confirmed.id.slice(0, 8).toUpperCase()}</small>
            {hasDeposit && (
              <p className="notice">
                Tu abono quedó pendiente de verificación.
              </p>
            )}
            <p className="muted">
              Para cambiar o cancelar tu cita, comunícate con quien te compartió
              este enlace.
            </p>
            <button
              className="button secondary"
              onClick={() => window.location.reload()}
            >
              Hacer otra reserva
            </button>
          </section>
        ) : (
          <div className="booking-layout">
            <nav className="booking-progress" aria-label="Pasos de la reserva">
              <ol className="steps">
                {["Tus servicios", "Día y hora", "Tus datos"].map(
                  (label, i) => (
                    <li
                      key={label}
                      aria-current={step === i + 1 ? "step" : undefined}
                      className={
                        step === i + 1 ? "current" : step > i + 1 ? "done" : ""
                      }
                    >
                      <span>
                        {step > i + 1 ? (
                          <Check size={15} />
                        ) : (
                          i + 1
                        )}
                      </span>
                      <div>
                        <strong>{label}</strong>
                      </div>
                    </li>
                  ),
                )}
              </ol>
            </nav>
            <section className="booking-content panel">
              <div className="step-heading">
                <h2 ref={heading} tabIndex={-1}>
                  {step === 1
                    ? "Elige tus servicios"
                    : step === 2
                      ? "Día y hora"
                      : "Tus datos"}
                </h2>
                <p>
                  {step === 1
                    ? "Toca una foto para ver las opciones."
                    : step === 2
                      ? "Horarios disponibles en hora de Colombia."
                      : "Completa la información para confirmar."}
                </p>
              </div>
              {!info.available && (
                <div className="notice">
                  <AlertCircle size={18} />
                  <span>
                    La agenda está en preparación. Puedes explorar nuestros
                    servicios y volver a reservar cuando esté habilitada.
                  </span>
                </div>
              )}
              {step === 1 && (
                <>
                  <ServicePicker
                    services={info.services}
                    value={selected}
                    categories={info.categories}
                    quantities={quantities}
                    onQuantityChange={(id, value) => {
                      setQuantities(current => ({ ...current, [id]: value }));
                      requestId.current++;
                      setLoading(false); setSlots([]); setDate(""); setStart("");
                    }}
                    onChange={(ids) => {
                      requestId.current++;
                      setLoading(false); setSlots([]);
                      setSelected(ids);
                      setDate("");
                      setStart("");
                    }}
                  />
                  <p className="price-note">
                    Precios orientativos. El valor final puede incluir extras.
                    <span className="image-note">Imágenes ilustrativas.</span>
                  </p>
                </>
              )}
              {step === 2 && (
                <>
                  <div className="date-time-layout">
                    <div className="calendar">
                      <div className="calendar-heading">
                        <strong>
                          {month.setLocale("es").toFormat("LLLL yyyy")}
                        </strong>
                        <span>
                          <button
                            type="button"
                            className="icon-button"
                            aria-label="Mes anterior"
                            disabled={
                              month.minus({ months: 1 }).endOf("month") <
                              firstDay
                            }
                            onClick={() => setMonth(month.minus({ months: 1 }))}
                          >
                            <ChevronLeft size={17} />
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            aria-label="Mes siguiente"
                            disabled={
                              month.plus({ months: 1 }).startOf("month") >
                              lastDay
                            }
                            onClick={() => setMonth(month.plus({ months: 1 }))}
                          >
                            <ChevronRight size={17} />
                          </button>
                        </span>
                      </div>
                      <div className="calendar-grid">
                        {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((d) => (
                          <span className="weekday" key={d}>
                            {d}
                          </span>
                        ))}
                        {days.map((day) => {
                          const disabled =
                            day < firstDay ||
                            day > lastDay ||
                            day.month !== month.month;
                          return (
                            <button
                              type="button"
                              key={day.toISODate()}
                              disabled={disabled}
                              aria-label={day
                                .setLocale("es")
                                .toFormat("cccc d 'de' LLLL")}
                              aria-pressed={date === day.toISODate()}
                              className={
                                date === day.toISODate() ? "selected" : ""
                              }
                              onClick={() => void chooseDate(day.toISODate()!)}
                            >
                              {day.day}
                            </button>
                          );
                        })}
                      </div>
                      <p className="calendar-zone">Hora de Colombia · GMT−5</p>
                    </div>
                    <div className="time-picker">
                      <h3>
                        {date
                          ? DateTime.fromISO(date)
                              .setLocale("es")
                              .toFormat("cccc d 'de' LLLL")
                          : "Elige un día"}
                      </h3>
                      <div className="time-slots" aria-busy={loading}>
                        {loading ? (
                          <p className="muted" role="status">
                            Buscando tu espacio…
                          </p>
                        ) : slots.length ? (
                          slots.map((slot) => (
                            <button
                              type="button"
                              className={start === slot ? "selected" : ""}
                              key={slot}
                              aria-pressed={start === slot}
                              onClick={() => setStart(slot)}
                            >
                              {localTime(slot)}
                              {start === slot && <Check size={15} />}
                            </button>
                          ))
                        ) : (
                          <p className="empty-inline">
                            No hay horarios disponibles para estos servicios en
                            este día. Prueba otra fecha.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="booking-hint">
                    <Clock3 size={17} />
                    <span>
                      Reservas con al menos {info.leadHours} horas de
                      anticipación y hasta {info.horizonDays} días adelante.
                    </span>
                  </div>
                </>
              )}
              {step === 3 && (
                <form id={contactFormId} onSubmit={submit}>
                  <div className="form-grid three">
                    <label className="field">
                      Tu nombre <span className="required">Obligatorio</span>
                      <input
                        autoComplete="name"
                        required
                        minLength={2}
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="¿Cómo te llamas?"
                      />
                    </label>
                    <label className="field">
                      Número de WhatsApp{" "}
                      <span className="required">Obligatorio</span>
                      <input
                        type="tel"
                        autoComplete="tel-national"
                        inputMode="numeric"
                        pattern="[0-9]{10}"
                        required
                        value={phone}
                        onChange={(e) => setPhone(nationalPhone(e.target.value))}
                        placeholder="300 000 0000"
                      />
                      <small>Escribe los 10 dígitos, sin indicativo de país.</small>
                    </label>
                    <label className="field">
                      Correo electrónico <span className="required">Obligatorio</span>
                      <input
                        type="email"
                        ref={emailInput}
                        name="email"
                        autoComplete="email"
                        required
                        maxLength={254}
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setEmailError(""); }}
                        aria-invalid={emailError ? true : undefined}
                        aria-describedby={emailError ? contactFormId + "-email-error" : undefined}
                        placeholder="nombre@ejemplo.com"
                      />
                      {emailError && <small id={contactFormId + "-email-error"} className="error-message" role="alert">{emailError}</small>}
                    </label>
                  </div>
                  <fieldset className="deposit-fieldset">
                    <legend>¿Ya realizaste un abono?</legend>
                    <p className="muted">
                      Puedes reservar aunque todavía no hayas abonado.
                    </p>
                    <div className="segmented">
                      <label className={!hasDeposit ? "selected" : ""}>
                        <input
                          type="radio"
                          name="abono"
                          checked={!hasDeposit}
                          onChange={() => setHasDeposit(false)}
                        />{" "}
                        No he abonado
                      </label>
                      <label className={hasDeposit ? "selected" : ""}>
                        <input
                          type="radio"
                          name="abono"
                          checked={hasDeposit}
                          onChange={() => setHasDeposit(true)}
                        />{" "}
                        Sí, ya hice un abono
                      </label>
                    </div>
                    {hasDeposit && (
                      <div className="form-grid deposit-details">
                        <label className="field">
                          Valor abonado (COP)
                          <input
                            type="number"
                            min={1}
                            max={1000000000}
                            step={1}
                            inputMode="numeric"
                            required
                            value={deposit}
                            onChange={(e) => setDeposit(e.target.value)}
                            placeholder="Ej. 20000"
                          />
                        </label>
                        <label className="field">
                          Comprobante del abono
                          <span className="upload-control">
                            <Upload size={18} />
                            <span>{receipt?.name || "Seleccionar imagen"}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              required
                              onChange={(e) =>
                                setReceipt(e.target.files?.[0] || null)
                              }
                            />
                          </span>
                          <small>JPG, PNG o WebP · Hasta 5 MB.</small>
                        </label>
                      </div>
                    )}
                  </fieldset>
                  <label className="consent">
                    <input
                      type="checkbox"
                      required
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    <span>
                      Autorizo el uso de mis datos para gestionar mi cita y sus
                      pagos.{" "}
                      <Link href="/privacidad" target="_blank">
                        Ver privacidad
                      </Link>
                      .
                    </span>
                  </label>
                </form>
              )}
            </section>
            <aside className="booking-summary">
              <h2>Tu reserva</h2>
              {services.length ? (
                <>
                  <div className="summary-services">
                    {services.map((s) => (
                      <div key={s.id}>
                        <strong>{s.category}</strong>
                        <span>{s.name}</span>
                        <small>{priceRange(s.baseCOP)}</small>
                      </div>
                    ))}
                  </div>
                  <div className="summary-total">
                    <span>Total estimado</span>
                    <strong>{priceRange(base)}</strong>
                  </div>
                  <p className="summary-duration">
                    <Clock3 size={16} />
                    {duration(minutes)}
                  </p>
                  {start && (
                    <p className="summary-date">
                      <CalendarDays size={16} />
                      {localDate(start)} · {localTime(start)}
                    </p>
                  )}
                </>
              ) : (
                <p className="muted">
                  Aún no has elegido servicios.
                </p>
              )}
              <div className="summary-footnote">
                No necesitas abonar para reservar.
              </div>
              <div className="summary-actions">
                {error && <div className="error-message" role="alert"><AlertCircle size={18} />{error}</div>}
                {step === 1 && <>
                  {invalidQuantities && <p className="error-message" role="alert">Revisa las cantidades de los servicios seleccionados.</p>}
                  <p className="muted">{services.length} {services.length === 1 ? "servicio seleccionado" : "servicios seleccionados"}</p>
                  <button className="button" disabled={!selected.length || !info.available || (invalidQuantities)} onClick={() => go(2)}>
                    Elegir día y hora <ArrowRight size={17} />
                  </button>
                </>}
                {step === 2 && <>
                  <button type="button" className="text-button" onClick={() => go(1)}><ArrowLeft size={16} /> Servicios</button>
                  <button className="button" disabled={!start || loading} onClick={() => go(3)}>Continuar <ArrowRight size={17} /></button>
                </>}
                {step === 3 && <>
                  <button type="button" className="text-button" disabled={busy} onClick={() => go(2)}><ArrowLeft size={16} /> Día y hora</button>
                  <button className="button" type="submit" form={contactFormId} disabled={busy || !consent}>
                    {busy ? "Confirmando…" : "Confirmar mi cita"}{!busy && <Check size={17} />}
                  </button>
                </>}
              </div>
            </aside>
          </div>
        )}
        <footer className="public-footer">
          <span>VALNNAILS</span>
          <Link href="/privacidad">Privacidad</Link>
          <span>Precios en COP</span>
        </footer>
      </main>
    </div>
  );
}
