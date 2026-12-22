"use client";
import { useState, type CSSProperties } from "react";
import { DateTime } from "luxon";
import { ChevronLeft, ChevronRight, Search, Plus } from "lucide-react";
import { ZONE, type DataState, type Appointment } from "@/lib/model";
import {
  calendarSegments,
  segmentsOnDay,
  layoutSegments,
  type CalendarSegment,
} from "@/lib/calendar";
import { employeeColor } from "@/lib/employee-color";
type View = "week" | "day" | "month";
export function AdminCalendar({
  state,
  busy,
  onOpen,
  onCreate,
}: {
  state: DataState;
  busy: boolean;
  onOpen: (a: Appointment) => void;
  onCreate: (start: string) => void;
}) {
  const [date, setDate] = useState(DateTime.now().setZone(ZONE).toISODate()!),
    [view, setView] = useState<View>("week");
  const [employee, setEmployee] = useState("all"),
    [status, setStatus] = useState("confirmed"),
    [search, setSearch] = useState("");
  const [fullDay, setFullDay] = useState(false);
  const now = DateTime.now().toMillis();
  const anchor = DateTime.fromISO(date, { zone: ZONE }).setLocale("es");
  const start =
    view === "week"
      ? anchor.startOf("week")
      : view === "month"
        ? anchor.startOf("month").startOf("week")
        : anchor.startOf("day");
  const count =
    view === "month"
      ? Math.ceil(
          anchor.endOf("month").endOf("week").diff(start, "days").days / 7,
        ) * 7
      : view === "week"
        ? 7
        : 1;
  const days = Array.from({ length: count }, (_, i) => start.plus({ days: i }));
  const segments = calendarSegments(
    state.appointments.filter(
      (a) =>
        (status === "all" || a.status === status) &&
        (!search ||
          (
            a.name +
            " " +
            a.phone +
            " " +
            a.lines.map((l) => l.category + " " + l.name).join(" ")
          )
            .toLowerCase()
            .includes(search.toLowerCase())),
    ),
  ).filter(
    (s) =>
      employee === "all" ||
      (employee === "none" ? !s.employeeId : s.employeeId === employee),
  );
  function team(s: CalendarSegment) {
    const i = state.employees.findIndex((e) => e.id === s.employeeId);
    return {
      name: state.employees[i]?.name || "Sin asignar",
      color: employeeColor(state.employees[i], i),
    };
  }
  function event(s: CalendarSegment, style?: CSSProperties) {
    const e = team(s),
      time =
        DateTime.fromMillis(s.start, { zone: ZONE }).toFormat("HH:mm") +
        "–" +
        DateTime.fromMillis(s.end, { zone: ZONE }).toFormat("HH:mm");
    return (
      <button
        key={s.id}
        className={"calendar-event status-" + s.appointment.status + (s.appointment.conflicts.length ? " has-conflict" : "")}
        style={{ ...style, "--event-color": e.color } as CSSProperties}
        onClick={() => onOpen(s.appointment)}
        title={
          s.appointment.name + " · " + s.service + " · " + e.name + " · " + time
        }
      >
        <strong>{s.appointment.conflicts.length > 0 && <span className="calendar-conflict" aria-label="Revisar conflicto">⚠ </span>}{s.appointment.name}</strong>
        <span>
          {time} · {s.service}
        </span>
        <small>
          {e.name}
          {s.appointment.status === "cancelled"
            ? " · Cancelada"
            : s.appointment.status === "completed"
              ? " · Atendida"
              : ""}
        </small>
      </button>
    );
  }
  const visible = days.flatMap((d) => segmentsOnDay(segments, d.toISODate()!));
  const opening = state.settings.weekly
    .flatMap((d) => d.intervals)
    .map((i) => Number(i.start.slice(0, 2)));
  const closing = state.settings.weekly
    .flatMap((d) => d.intervals)
    .map((i) =>
      Number(i.end.slice(0, 2)) + 1,
    );
  const fromHour = fullDay ? 0 : Math.max(
    0,
    Math.min(
      9,
      ...opening,
      ...visible.map((s) => DateTime.fromMillis(s.start, { zone: ZONE }).hour),
    ),
  );
  const untilHour = fullDay ? 24 : Math.min(
    24,
    Math.max(
      20,
      ...closing,
      ...days.flatMap((d) => segmentsOnDay(segments, d.toISODate()!).map((s) =>
        Math.ceil((s.end - d.startOf("day").toMillis()) / 3600_000),
      )),
    ),
  );
  const hours = Array.from(
    { length: untilHour - fromHour },
    (_, i) => i + fromHour,
  );
  function move(direction: number) {
    setDate(
      anchor
        .plus(
          view === "month"
            ? { months: direction }
            : view === "week"
              ? { weeks: direction }
              : { days: direction },
        )
        .toISODate()!,
    );
  }
  return (
    <section
      className="admin-panel calendar-panel"
      aria-label="Calendario de agendamientos"
    >
      <div className="calendar-heading">
        <div>
          <span className="eyebrow">TU EQUIPO, EN UN SOLO LUGAR</span>
          <h2>
            {view === "week"
              ? start.toFormat("d LLL") +
                " – " +
                start.plus({ days: 6 }).toFormat("d LLL yyyy")
              : view === "month"
                ? anchor.toFormat("LLLL yyyy")
                : anchor.toFormat("cccc d LLL yyyy")}
          </h2>
        </div>
        <div className="calendar-navigation">
          <button
            className="icon-button"
            aria-label="Periodo anterior"
            onClick={() => move(-1)}
          >
            <ChevronLeft size={20} />
          </button>
          <button
            className="button secondary"
            onClick={() => setDate(DateTime.now().setZone(ZONE).toISODate()!)}
          >
            Hoy
          </button>
          <button
            className="icon-button"
            aria-label="Periodo siguiente"
            onClick={() => move(1)}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="calendar-toolbar">
        <label className="search-field">
          <Search size={17} />
          <input
            aria-label="Buscar agendamientos"
            placeholder="Nombre, teléfono o servicio"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label className="field">
          Fecha
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
        </label>
        <label className="field">
          Empleada
          <select
            value={employee}
            onChange={(e) => setEmployee(e.target.value)}
          >
            <option value="all">Todo el equipo</option>
            <option value="none">Sin asignar</option>
            {state.employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
                {!e.active && " (inactiva)"}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Estado
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="confirmed">Confirmadas</option>
            <option value="completed">Atendidas</option>
            <option value="cancelled">Canceladas</option>
            <option value="all">Todas</option>
          </select>
        </label>
      </div>
      <div className="calendar-options">
        <div
          className="calendar-views"
          role="group"
          aria-label="Vista del calendario"
        >
          {(
            [
              ["day", "Día"],
              ["week", "Semana"],
              ["month", "Mes"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              aria-pressed={view === value}
              className={view === value ? "active" : ""}
              onClick={() => setView(value)}
            >
              {label}
            </button>
          ))}
        </div>
        {view !== "month" && (
          <button
            className="button secondary calendar-hours-toggle"
            aria-pressed={fullDay}
            onClick={() => setFullDay(!fullDay)}
          >
            {fullDay ? "Mostrar horario habitual" : "Mostrar 24 horas"}
          </button>
        )}
        <div className="calendar-legend">
          <span>
            <i style={{ background: employeeColor(undefined) }} />
            Sin asignar
          </span>
          {state.employees.map((e, i) => (
            <span key={e.id}>
              <i style={{ background: employeeColor(e, i) }} />
              {e.name}
            </span>
          ))}
        </div>
      </div>
      {view !== "month" ? (
        <>
          <p className="calendar-help">
            Puedes registrar a cualquier hora y en días sin atención. Toca una cita para ver sus detalles.{" "}
            {view === "week"
              ? "En el celular puedes deslizar la semana o elegir Día."
              : "Elige un espacio libre para registrar una cita."}
          </p>
          <div
            className="calendar-scroll"
            tabIndex={0}
            aria-label="Calendario por horas; desplazamiento horizontal y vertical"
          >
            <div
              className={
                "calendar-time-grid " +
                (view === "week" ? "calendar-week" : "calendar-day")
              }
              style={{ "--days": days.length } as CSSProperties}
            >
              <div className="calendar-corner">Hora</div>
              {days.map((d) => (
                <button
                  key={d.toISODate()}
                  className={
                    "calendar-day-heading" +
                    (d.hasSame(DateTime.now().setZone(ZONE), "day")
                      ? " is-today"
                      : "")
                  }
                  onClick={() => {
                    setDate(d.toISODate()!);
                    setView("day");
                  }}
                >
                  {d.toFormat("ccc")}
                  <strong>{d.toFormat("d")}</strong>
                </button>
              ))}
              <div
                className="calendar-hours"
                style={{ height: hours.length * 80 }}
              >
                {hours.map((h) => (
                  <span key={h} style={{ top: (h - fromHour) * 80 }}>
                    {String(h).padStart(2, "0")}:00
                  </span>
                ))}
              </div>
              {days.map((d) => (
                <div
                  key={d.toISODate()}
                  className="calendar-day-column"
                  style={{ height: hours.length * 80 }}
                >
                  {hours.flatMap((h) =>
                    [0, 30].map((m) => (
                      <button
                        key={h + ":" + m}
                        className="calendar-slot"
                        tabIndex={
                          d.set({ hour: h, minute: m }).toMillis() >= now &&
                          ((h === fromHour && m === 0) || d.set({ hour: h, minute: m }).minus({ minutes: 30 }).toMillis() < now)
                            ? 0 : -1
                        }
                        disabled={
                          busy ||
                          d.set({ hour: h, minute: m }).toMillis() <
                            now
                        }
                        onKeyDown={(e) => {
                          const delta = (
                            {
                              ArrowDown: 1,
                              ArrowUp: -1,
                              ArrowRight: hours.length * 2,
                              ArrowLeft: -hours.length * 2,
                            } as Record<string, number>
                          )[e.key];
                          if (!delta) return;
                          e.preventDefault();
                          const buttons = Array.from(
                            e.currentTarget
                              .closest(".calendar-time-grid")!
                              .querySelectorAll<HTMLButtonElement>(
                                ".calendar-slot",
                              ),
                          );
                          let i = buttons.indexOf(e.currentTarget) + delta;
                          while (
                            i >= 0 &&
                            i < buttons.length &&
                            buttons[i].disabled
                          )
                            i += delta;
                          buttons[i]?.focus();
                        }}
                        style={{ top: (((h - fromHour) * 60 + m) / 60) * 80 }}
                        aria-label={
                          "Registrar agendamiento " +
                          d.toFormat("dd LLL") +
                          " " +
                          h +
                          ":" +
                          String(m).padStart(2, "0")
                        }
                        onClick={() =>
                          onCreate(d.set({ hour: h, minute: m }).toISO()!)
                        }
                      />
                    )),
                  )}
                  {layoutSegments(segmentsOnDay(segments, d.toISODate()!)).map(
                    (s) =>
                      event(s, {
                        top:
                          ((s.start -
                            d.startOf("day").toMillis() -
                            fromHour * 3600_000) /
                            3600_000) *
                          80,
                        height: Math.max(
                          26,
                          ((s.end - s.start) / 3600_000) * 80 - 2,
                        ),
                        left: `calc(${(s.column / s.columns) * 100}% + 2px)`,
                        width: `calc(${100 / s.columns}% - 4px)`,
                      }),
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="calendar-scroll month-scroll">
          <div className="calendar-month">
            {Array.from({ length: 7 }, (_, i) => (
              <div className="calendar-month-label" key={i}>
                {start.plus({ days: i }).toFormat("ccc")}
              </div>
            ))}
            {days.map((d) => {
              const items = segmentsOnDay(segments, d.toISODate()!);
              return (
                <div
                  key={d.toISODate()}
                  className={
                    "calendar-month-day" +
                    (d.month !== anchor.month ? " outside" : "")
                  }
                >
                  <div className="calendar-month-date">
                    <button
                      aria-label={"Ver día " + d.toFormat("dd LLL yyyy")}
                      onClick={() => {
                        setDate(d.toISODate()!);
                        setView("day");
                      }}
                    >
                      {d.day}
                    </button>
                    <button
                      className="icon-button"
                      disabled={busy}
                      aria-label={"Registrar agendamiento " + d.toISODate()}
                      onClick={() => onCreate(d.set({ hour: 9 }).toISO()!)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  {items.slice(0, 3).map((s) => event(s))}
                  {items.length > 3 && (
                    <button
                      className="text-button"
                      onClick={() => {
                        setDate(d.toISODate()!);
                        setView("day");
                      }}
                    >
                      Ver {items.length - 3} más
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {!visible.length && (
        <p className="empty-inline" role="status">
          No hay agendamientos en este periodo con los filtros elegidos.
        </p>
      )}
    </section>
  );
}
