"use client";
import { useState } from "react";
import { Plus, Trash2, Save } from "lucide-react";
import type { Settings, DataState } from "@/lib/model";
import type { SaveCommand } from "./admin-types";
import { duration, money } from "@/lib/format";
import { employeeColor } from "@/lib/employee-color";
const weekdays = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
export function Availability({
  initial,
  onSave,
  busy,
}: {
  initial: Settings;
  onSave: SaveCommand;
  busy: boolean;
}) {
  const [s, set] = useState<Settings>(structuredClone(initial)),
    [block, setBlock] = useState({
      date: "",
      start: "09:00",
      end: "18:00",
      label: "",
    });
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    await onSave({ type: "settings", settings: s });
  }
  return (
    <form onSubmit={submit} className="settings-form">
      <section className="admin-panel">
        <div className="section-title">
          <div>
            <span className="eyebrow">TU DISPONIBILIDAD</span>
            <h2>Un horario a tu medida</h2>
            <p>Estas franjas indican las horas de inicio, incluida la hora final. La cita puede terminar después o continuar durante una pausa.</p>
          </div>
          <label className="switch-label">
            <input
              type="checkbox"
              checked={s.enabled}
              onChange={(e) => set({ ...s, enabled: e.target.checked })}
            />
            <span>Reservas {s.enabled ? "activas" : "desactivadas"}</span>
          </label>
        </div>
        <div className="weekly-schedule">
          {s.weekly.map((day, index) => (
            <div className="weekday-row" key={day.day}>
              <strong>{weekdays[day.day - 1]}</strong>
              <div className="day-intervals">
                {day.intervals.length ? (
                  day.intervals.map((range, i) => (
                    <div className="interval" key={i}>
                      <input
                        type="time"
                        aria-label={
                          "Apertura " +
                          weekdays[day.day - 1] +
                          " franja " +
                          (i + 1)
                        }
                        required
                        value={range.start}
                        onChange={(e) =>
                          set({
                            ...s,
                            weekly: s.weekly.map((d, n) =>
                              n === index
                                ? {
                                    ...d,
                                    intervals: d.intervals.map((r, k) =>
                                      k === i
                                        ? { ...r, start: e.target.value }
                                        : r,
                                    ),
                                  }
                                : d,
                            ),
                          })
                        }
                      />
                      <span>a</span>
                      <input
                        type="time"
                        aria-label={
                          "Cierre " +
                          weekdays[day.day - 1] +
                          " franja " +
                          (i + 1)
                        }
                        required
                        value={range.end}
                        onChange={(e) =>
                          set({
                            ...s,
                            weekly: s.weekly.map((d, n) =>
                              n === index
                                ? {
                                    ...d,
                                    intervals: d.intervals.map((r, k) =>
                                      k === i
                                        ? { ...r, end: e.target.value }
                                        : r,
                                    ),
                                  }
                                : d,
                            ),
                          })
                        }
                      />
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={"Quitar franja " + weekdays[day.day - 1]}
                        onClick={() =>
                          set({
                            ...s,
                            weekly: s.weekly.map((d, n) =>
                              n === index
                                ? {
                                    ...d,
                                    intervals: d.intervals.filter(
                                      (_, k) => k !== i,
                                    ),
                                  }
                                : d,
                            ),
                          })
                        }
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))
                ) : (
                  <span className="muted">Cerrado</span>
                )}
              </div>
              <button
                type="button"
                className="text-button"
                disabled={day.intervals.length >= 4}
                onClick={() =>
                  set({
                    ...s,
                    weekly: s.weekly.map((d, n) =>
                      n === index
                        ? {
                            ...d,
                            intervals: [
                              ...d.intervals,
                              { start: "09:00", end: "18:00" },
                            ],
                          }
                        : d,
                    ),
                  })
                }
              >
                <Plus size={15} /> Franja
              </button>
            </div>
          ))}
        </div>
      </section>
      <section className="admin-panel">
        <div className="section-title">
          <div>
            <h2>Reglas para reservar</h2>
            <p>
              Los servicios y su margen deben caber completos dentro del
              horario.
            </p>
          </div>
        </div>
        <div className="form-grid three">
          {[
            { key: "capacity", label: "Citas simultáneas", min: 0, max: 50 },
            {
              key: "leadHours",
              label: "Anticipación mínima (horas)",
              min: 0,
              max: 168,
            },
            {
              key: "horizonDays",
              label: "Reservar hasta (días)",
              min: 1,
              max: 90,
            },
            {
              key: "stepMin",
              label: "Intervalo de inicio (minutos)",
              min: 5,
              max: 120,
            },
            {
              key: "bufferMin",
              label: "Margen entre citas (minutos)",
              min: 0,
              max: 120,
            },
          ].map((field) => (
            <label className="field" key={field.key}>
              {field.label}
              <input
                type="number"
                required
                min={field.min}
                max={field.max}
                step={1}
                value={s[field.key as keyof Settings] as number}
                onChange={(e) =>
                  set({ ...s, [field.key]: Number(e.target.value) })
                }
              />
            </label>
          ))}
        </div>
      </section>
      <section className="admin-panel">
        <div className="section-title">
          <div>
            <h2>Fechas y espacios bloqueados</h2>
            <p>Úsalos para descansos especiales, vacaciones o compromisos.</p>
          </div>
        </div>
        <div className="form-grid block-form">
          <label className="field">
            Fecha
            <input
              type="date"
              value={block.date}
              onChange={(e) => setBlock({ ...block, date: e.target.value })}
            />
          </label>
          <label className="field">
            Desde
            <input
              type="time"
              value={block.start}
              onChange={(e) => setBlock({ ...block, start: e.target.value })}
            />
          </label>
          <label className="field">
            Hasta
            <input
              type="time"
              value={block.end}
              onChange={(e) => setBlock({ ...block, end: e.target.value })}
            />
          </label>
          <label className="field">
            Motivo
            <input
              maxLength={120}
              value={block.label}
              onChange={(e) => setBlock({ ...block, label: e.target.value })}
              placeholder="Ej. Día de descanso"
            />
          </label>
          <button
            type="button"
            className="button secondary"
            disabled={!block.date || block.end <= block.start}
            onClick={() => {
              set({
                ...s,
                blocks: [...s.blocks, { ...block, id: crypto.randomUUID() }],
              });
              setBlock({ ...block, date: "", label: "" });
            }}
          >
            <Plus size={15} /> Añadir
          </button>
        </div>
        <div className="block-list">
          {s.blocks.map((b) => (
            <div key={b.id}>
              <CalendarLabel date={b.date} />
              <span>
                {b.start} – {b.end}
              </span>
              <strong>{b.label || "Bloqueo"}</strong>
              <button
                type="button"
                className="icon-button"
                aria-label="Quitar bloqueo"
                onClick={() =>
                  set({ ...s, blocks: s.blocks.filter((i) => i.id !== b.id) })
                }
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </section>
      <div className="settings-save">
        <button className="button" disabled={busy}>
          <Save size={17} />
          {busy ? "Guardando…" : "Guardar disponibilidad"}
        </button>
      </div>
    </form>
  );
}
function CalendarLabel({ date }: { date: string }) {
  return (
    <span className="block-date">{date.split("-").reverse().join("/")}</span>
  );
}
export function Team({
  state,
  onSave,
  busy,
}: {
  state: DataState;
  onSave: SaveCommand;
  busy: boolean;
}) {
  const [name, setName] = useState("");
  return (
    <section className="admin-panel">
      <div className="section-title">
        <div>
          <h2>Tu equipo</h2>
          <p>Los empleados se asignan internamente a cada servicio.</p>
        </div>
      </div>
      <form
        className="team-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await onSave({ type: "employee", name, active: true }))
            setName("");
        }}
      >
        <label className="field">
          Nombre del empleado
          <input
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Escribe su nombre"
          />
        </label>
        <button className="button" disabled={busy}>
          <Plus size={16} /> Añadir empleado
        </button>
      </form>
      <div className="team-grid">
        {state.employees.map((employee, index) => (
          <div className="team-card" key={employee.id}>
            <span className="avatar">
              {employee.name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{employee.name}</strong>
              <small>
                {employee.active ? "Activo" : "Inactivo"} ·{" "}
                {
                  state.appointments
                    .filter((a) => a.status === "confirmed")
                    .flatMap((a) => a.lines)
                    .filter((l) => l.employeeId === employee.id).length
                }{" "}
                servicios asignados
              </small>
            </div>
            <button
              className="text-button"
              type="button"
              disabled={busy}
              onClick={() =>
                void onSave({
                  type: "employee",
                  ...employee,
                  active: !employee.active,
                })
              }
            >
              {employee.active ? "Desactivar" : "Activar"}
            </button>
            <span className="sr-only">{index + 1}</span>
            <form className="team-color" onSubmit={e => { e.preventDefault(); const color = String(new FormData(e.currentTarget).get("color")); void onSave({ type: "employee", ...employee, color }); }}>
              <label>Color de {employee.name}<input name="color" type="color" aria-label={"Color de " + employee.name} defaultValue={employeeColor(employee, index)} key={employee.color || "default"} disabled={busy} /></label>
              <button className="text-button" disabled={busy}>Guardar color</button>
            </form>
          </div>
        ))}
      </div>
      {!state.employees.length && (
        <p className="empty-inline">
          Añade tu primer empleado para comenzar a asignar servicios.
        </p>
      )}
    </section>
  );
}
export function Catalog({
  state,
  onSave,
  busy,
}: {
  state: DataState;
  onSave: SaveCommand;
  busy: boolean;
}) {
  return (
    <section className="admin-panel">
      <div className="section-title">
        <div>
          <h2>Servicios y precios</h2>
          <p>
            Los cambios se aplican a nuevas reservas. Los registros anteriores
            conservan sus valores.
          </p>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Servicio</th>
              <th>Base (COP)</th>
              <th>Duración</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {state.services.map((service) => (
              <CatalogRow
                key={
                  service.id +
                  service.baseCOP +
                  service.durationMin +
                  service.active +
                  service.name
                }
                service={service}
                onSave={onSave}
                busy={busy}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function CatalogRow({
  service,
  onSave,
  busy,
}: {
  service: DataState["services"][number];
  onSave: SaveCommand;
  busy: boolean;
}) {
  const [s, set] = useState(service);
  return (
    <tr>
      <td>
        <strong>{s.category}</strong>
        <input
          aria-label={"Nombre de " + s.category + " " + service.name}
          value={s.name}
          onChange={(e) => set({ ...s, name: e.target.value })}
        />
        <small>
          Rango: {money(s.baseCOP)} – {money(Math.round(s.baseCOP * 1.3))}
        </small>
      </td>
      <td>
        <input
          className="price-input"
          aria-label={"Precio base de " + service.name}
          type="number"
          min={0}
          max={1000000000}
          value={s.baseCOP}
          onChange={(e) => set({ ...s, baseCOP: Number(e.target.value) })}
        />
      </td>
      <td>
        <input
          className="duration-input"
          aria-label={"Duración de " + service.name}
          type="number"
          min={5}
          max={600}
          value={s.durationMin}
          onChange={(e) => set({ ...s, durationMin: Number(e.target.value) })}
        />
        <small>{duration(s.durationMin)}</small>
      </td>
      <td>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={s.active}
            onChange={(e) => set({ ...s, active: e.target.checked })}
          />{" "}
          Activo
        </label>
      </td>
      <td>
        <button
          type="button"
          className="text-button"
          disabled={busy || JSON.stringify(s) === JSON.stringify(service)}
          onClick={() => void onSave({ type: "catalog", service: s })}
        >
          Guardar
        </button>
      </td>
    </tr>
  );
}
