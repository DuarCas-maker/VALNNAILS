"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DateTime } from "luxon";
import { BarChart3, CalendarDays, ClipboardCheck, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import type { DataState } from "@/lib/model";
import { money } from "@/lib/format";
import {
  buildStatistics, statisticsPresetRange, validateStatisticsRange,
  type StatisticsGrouping, type StatisticsMode, type StatisticsPreset, type StatisticsReport, type StatisticsRow,
} from "@/lib/statistics";

const number = (value: number) => new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(value);
const compactMoney = (value: number) => new Intl.NumberFormat("es-CO", {
  style: "currency", currency: "COP", notation: "compact", maximumFractionDigits: 1,
}).format(value);
const percent = (value: number) => new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(value) + " %";
const shortDate = (value: string) => DateTime.fromISO(value).setLocale("es-CO").toFormat("d LLL");
const fullDate = (value: string) => DateTime.fromISO(value).setLocale("es-CO").toFormat("d 'de' LLLL 'de' yyyy");
const tick = { fill: "var(--muted)", fontSize: 11 };
const tooltipStyle = { border: "1px solid var(--line)", borderRadius: 8, fontSize: 12, color: "var(--ink)", maxWidth: 260 };

function EmptyChart({ children }: { children: ReactNode }) {
  return <div className="statistics-empty"><BarChart3 size={28} strokeWidth={1.4} aria-hidden="true" /><p>{children}</p></div>;
}

function ChartPanel({ title, description, children, control, wide = false }: {
  title: string; description: string; children: ReactNode; control?: ReactNode; wide?: boolean;
}) {
  return <section className={"admin-panel statistics-panel" + (wide ? " statistics-panel-wide" : "")} aria-label={title}>
    <div className="statistics-panel-heading"><div><h2>{title}</h2><p>{description}</p></div>{control}</div>
    {children}
  </section>;
}

function DailyChart({ report, quantity = false }: { report: StatisticsReport; quantity?: boolean }) {
  const scheduled = report.mode === "scheduled";
  const modeLabel = scheduled ? "Agendado" : "Realizado";
  const color = scheduled ? "var(--statistics-scheduled)" : "var(--primary)";
  const data = report.daily.map(day => {
    const count = scheduled ? day.scheduledCount : day.performedCount;
    const value = quantity ? count : scheduled ? day.scheduledCOP : day.performedCOP;
    return { date: day.date, count, value, label: count > 0 ? quantity ? number(value) : compactMoney(value) : "" };
  });
  const activeIndexes = data.flatMap((day, index) => day.count > 0 ? [index] : []);
  const hasActivity = activeIndexes.length > 0;
  const closestGap = activeIndexes.slice(1).reduce((gap, index, i) => Math.min(gap, index - activeIndexes[i]), Infinity);
  const minWidth = Number.isFinite(closestGap) ? Math.ceil((data.length - 1) * 56 / closestGap + 120) : 0;
  const firstIndex = activeIndexes[0] ?? 0;
  const firstDate = data[0]?.date, lastDate = data.at(-1)?.date;
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const firstPoint = firstIndex * (element.scrollWidth - 120) / Math.max(1, data.length - 1) + 74;
    const target = firstPoint > element.clientWidth - 80 ? firstPoint - 80 : 0;
    element.scrollLeft = Math.max(0, Math.min(element.scrollWidth - element.clientWidth, target));
  }, [report.mode, minWidth, firstIndex, firstDate, lastDate, data.length]);
  const title = quantity ? `Cantidad de servicios ${scheduled ? "agendados" : "realizados"} por día` : `Valor ${scheduled ? "agendado" : "realizado"} por día en COP`;
  const common = <>
    <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5" />
    <XAxis dataKey="date" tickFormatter={shortDate} tick={tick} tickLine={false} axisLine={false} minTickGap={28} />
    <YAxis width={quantity ? 36 : 74} tickFormatter={quantity ? number : compactMoney} tick={tick}
      tickLine={false} axisLine={false} allowDecimals={false} domain={[0, "auto"]} />
    <Tooltip labelFormatter={label => fullDate(String(label))} formatter={value => quantity ? number(Number(value)) : money(Number(value))}
      contentStyle={tooltipStyle} isAnimationActive={false} />
  </>;
  return <>
    <div className="statistics-legend" aria-label="Series de la gráfica">
      <span><i className={"statistics-key " + (scheduled ? "scheduled" : "performed")} />{modeLabel}</span>
    </div>
    {hasActivity ? <div ref={scroller} className="statistics-timeline-scroll" tabIndex={0} role="region" aria-label={title}>
      <div className="statistics-chart" style={{ minWidth }}>
      {quantity ? <BarChart responsive style={{ width: "100%", height: 300 }} data={data}
        margin={{ top: 28, right: 44, bottom: 8, left: 0 }} accessibilityLayer aria-label={title}>
        {common}
        <Bar name={modeLabel} dataKey="value" fill={color} radius={[3, 3, 0, 0]} maxBarSize={30} isAnimationActive={false}>
          <LabelList dataKey="label" position="top" offset={9} className="statistics-data-label" fill="var(--ink)" fontSize={11} halo />
        </Bar>
      </BarChart> : <LineChart responsive style={{ width: "100%", height: 300 }} data={data}
        margin={{ top: 28, right: 44, bottom: 8, left: 0 }} accessibilityLayer aria-label={title}>
        {common}
        <Line name={modeLabel} dataKey="value" stroke={color} strokeWidth={2.5}
          strokeDasharray={scheduled ? "6 4" : undefined} dot={false} activeDot={{ r: 5 }} isAnimationActive={false}>
          <LabelList dataKey="label" position="top" offset={10} className="statistics-data-label" fill="var(--ink)" fontSize={11} halo />
        </Line>
      </LineChart>}
      </div>
    </div> : <EmptyChart>{scheduled ? "No hay citas futuras" : "No hay servicios realizados"} en estas fechas. Prueba otro período.</EmptyChart>}
    {hasActivity && minWidth > 600 && <p className="statistics-chart-note">Desplaza la gráfica horizontalmente para explorar los días y sus valores.</p>}
    <details className="statistics-data">
      <summary>Ver datos por día</summary>
      <div className="statistics-table-scroll" tabIndex={0} role="region" aria-label={title + " · tabla"}>
        <table><caption className="sr-only">{title}</caption>
          <thead><tr><th scope="col">Día</th><th scope="col" className="number">{modeLabel}{quantity ? " · servicios" : " · COP"}</th></tr></thead>
          <tbody>{data.map(day => <tr key={day.date}><th scope="row">{shortDate(day.date)}</th>
            <td className="number">{quantity ? number(day.value) : money(day.value)}</td></tr>)}</tbody>
        </table>
      </div>
    </details>
  </>;
}

function RankingChart({ rows, measure, title, valueLabel }: { rows: StatisticsRow[]; measure: "count" | "valueCOP" | "sharePercent"; title: string; valueLabel: string }) {
  const format = measure === "count" ? number : measure === "sharePercent" ? percent : money;
  const axisFormat = measure === "valueCOP" ? compactMoney : format;
  return <>
    <div className="statistics-chart">
      <BarChart responsive style={{ width: "100%", height: Math.max(260, Math.min(8, rows.length) * 40 + 40) }}
        data={rows.slice(0, 8)} layout="vertical" margin={{ top: 8, right: 82, bottom: 8, left: 0 }}
        accessibilityLayer aria-label={title}>
        <CartesianGrid horizontal={false} stroke="var(--line)" strokeDasharray="3 5" />
        <XAxis type="number" domain={measure === "sharePercent" ? [0, 100] : [0, "auto"]} tickFormatter={axisFormat}
          tick={tick} tickLine={false} axisLine={false} allowDecimals={measure === "sharePercent"} minTickGap={20} />
        <YAxis type="category" dataKey="label" width={112} tick={tick} tickLine={false} axisLine={false}
          tickFormatter={value => String(value).length > 19 ? String(value).slice(0, 18) + "…" : String(value)} />
        <Tooltip formatter={value => [format(Number(value)), measure === "count" ? "Servicios" : measure === "sharePercent" ? "Participación" : valueLabel]}
          contentStyle={tooltipStyle} isAnimationActive={false} cursor={{ fill: "var(--soft)" }} />
        <Bar dataKey={measure} name={title} fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
          <LabelList dataKey={measure} position="right" offset={8} className="statistics-data-label" fill="var(--ink)" fontSize={11}
            formatter={value => axisFormat(Number(value))} halo />
        </Bar>
      </BarChart>
    </div>
    {rows.length > 8 && <p className="statistics-chart-note">Se muestran los primeros 8. Consulta la lista completa en los datos.</p>}
  </>;
}

function RankingTable({ rows, title, valueLabel, share = false, team = false }: {
  rows: StatisticsRow[]; title: string; valueLabel: string; share?: boolean; team?: boolean;
}) {
  const nails = rows.some(row => row.nails > 0);
  return <details className="statistics-data"><summary>Ver todos los datos</summary>
    <div className="statistics-table-scroll" tabIndex={0} role="region" aria-label={title}>
      <table><caption className="sr-only">{title}</caption>
        <thead><tr><th scope="col">{team ? "Empleada" : "Servicio"}</th>
          <th scope="col" className="number">Servicios</th><th scope="col" className="number">{valueLabel}</th>
          {share && <th scope="col" className="number">Participación</th>}{nails && <th scope="col" className="number">Uñas de Remiendos</th>}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}><th scope="row">{row.label}</th><td className="number">{number(row.count)}</td>
          <td className="number">{money(row.valueCOP)}</td>{share && <td className="number">{percent(row.sharePercent)}</td>}
          {nails && <td className="number">{row.nails ? number(row.nails) : "—"}</td>}</tr>)}</tbody>
      </table>
    </div>
  </details>;
}

export function AdminStatistics({ state, now }: { state: DataState; now: number }) {
  const [mode, setMode] = useState<StatisticsMode>("scheduled");
  const [preset, setPreset] = useState<StatisticsPreset | "custom">("month");
  const [customRange, setCustomRange] = useState(() => statisticsPresetRange("month", now));
  const [grouping, setGrouping] = useState<StatisticsGrouping>("category");
  const [teamMeasure, setTeamMeasure] = useState<"valueCOP" | "count">("valueCOP");
  const range = preset === "custom" ? customRange : statisticsPresetRange(preset, now);
  const error = validateStatisticsRange(range);
  const report = useMemo(() => error ? null : buildStatistics(state, { from: range.from, to: range.to }, now, mode),
    [state, range.from, range.to, now, mode, error]);
  const demand = report?.demand[grouping] || [], revenue = report?.revenue[grouping] || [];
  const team = useMemo(() => [...(report?.employees || [])].sort((a, b) => b[teamMeasure] - a[teamMeasure] || a.label.localeCompare(b.label, "es")), [report, teamMeasure]);
  const scheduled = mode === "scheduled";
  const modeLabel = scheduled ? "Agendado" : "Realizado";
  const valueLabel = scheduled ? "Valor agendado" : "Valor realizado";
  const demandTitle = scheduled ? "Servicios más agendados" : "Servicios más realizados";
  const revenueTitle = scheduled ? "Servicios con mayor valor agendado" : "Servicios que más facturan";
  const teamTitle = scheduled ? "Agenda por empleada" : "Producción por empleada";
  return <div className="statistics-module">
    <section className="admin-panel statistics-filters" aria-label="Filtros de estadísticas">
      <div className="statistics-intro"><span className="eyebrow">EL PULSO DE TU NEGOCIO</span>
        <h2>De la agenda a lo realizado</h2><p>Consulta tus próximos servicios o los que ya tienen su valor final confirmado.</p></div>
      <div className="statistics-mode-selector" role="group" aria-label="Mostrar gráficas de">
        <button type="button" aria-label="Agendado" aria-pressed={scheduled} onClick={() => setMode("scheduled")}>
          <CalendarDays size={24} aria-hidden="true" /><span><strong>Agendado</strong><small>Citas futuras</small></span>
        </button>
        <button type="button" aria-label="Realizado" aria-pressed={!scheduled} onClick={() => setMode("performed")}>
          <ClipboardCheck size={24} aria-hidden="true" /><span><strong>Realizado</strong><small>Valor final confirmado</small></span>
        </button>
      </div>
      <div className="statistics-filter-grid">
        <label className="field">Período<select value={preset} onChange={event => {
          if (event.target.value === "custom") setCustomRange(range);
          setPreset(event.target.value as StatisticsPreset | "custom");
        }}><option value="month">Este mes</option><option value="last30">Últimos 30 días</option>
          <option value="next30">Próximos 30 días</option><option value="custom">Personalizado</option></select></label>
        <label className="field">Desde<input type="date" value={range.from} aria-invalid={!!error} aria-describedby={error ? "statistics-range-error" : undefined}
          onChange={event => { setCustomRange({ ...range, from: event.target.value }); setPreset("custom"); }} /></label>
        <label className="field">Hasta<input type="date" value={range.to} aria-invalid={!!error} aria-describedby={error ? "statistics-range-error" : undefined}
          onChange={event => { setCustomRange({ ...range, to: event.target.value }); setPreset("custom"); }} /></label>
        <label className="field">Agrupar rankings<select value={grouping} onChange={event => setGrouping(event.target.value as StatisticsGrouping)}>
          <option value="category">Por categoría</option><option value="service">Por variante</option></select></label>
      </div>
      {error && <p className="error-message" id="statistics-range-error" role="alert">{error}</p>}
      <p className="statistics-period"><CalendarDays size={15} aria-hidden="true" />
        {error ? "Ajusta las fechas para ver las estadísticas." : `${fullDate(range.from)} — ${fullDate(range.to)} · Colombia · COP`}</p>
    </section>
    {report && <>
      <div className="statistics-cards" role="group" aria-label="Totales del período">
        <article className="statistics-card"><span><CalendarDays size={20} aria-hidden="true" />Total agendado</span>
          <strong>{money(report.summary.scheduledCOP)}</strong><small>Valor base de las citas futuras</small></article>
        <article className="statistics-card"><span><Wallet size={20} aria-hidden="true" />Total cobrado</span>
          <strong>{money(report.summary.collectedCOP)}</strong><small>Abonos verificados + pagos de servicios realizados</small></article>
        <article className="statistics-card"><span><Wallet size={20} aria-hidden="true" />Pendiente por cobrar</span>
          <strong>{money(report.summary.balanceCOP)}</strong><small>Servicios realizados con pago por registrar</small></article>
      </div>
      <div className="statistics-definition" aria-live="polite"><strong>Gráficas de {modeLabel}</strong>
        <p>{scheduled ? "Todas las gráficas muestran únicamente citas confirmadas que aún no comienzan, por su valor base y fecha programada."
          : "Todas las gráficas muestran únicamente servicios realizados con valor final confirmado: base + extras, por su fecha de atención. Incluye servicios sin reserva."}</p></div>
      <div className="statistics-grid">
        <ChartPanel wide title={valueLabel + " por día"} description="Día en el eje horizontal · valor en pesos colombianos en el vertical.">
          <div className="statistics-highlights"><span>{valueLabel}<strong>{money(scheduled ? report.summary.scheduledCOP : report.summary.performedCOP)}</strong></span></div>
          <DailyChart report={report} />
        </ChartPanel>
        <ChartPanel wide title={"Servicios " + (scheduled ? "agendados" : "realizados") + " por día"} description="Cada servicio cuenta una vez, aunque una atención incluya varios.">
          <div className="statistics-highlights"><span>Servicios {scheduled ? "agendados" : "realizados"}<strong>{number(scheduled ? report.summary.scheduledServices : report.summary.performedServices)}</strong></span></div>
          <DailyChart report={report} quantity />
          {(scheduled ? report.summary.scheduledNails : report.summary.performedNails) > 0 && <p className="statistics-chart-note">Remiendos cuenta como un servicio por atención.
            Uñas {scheduled ? "agendadas" : "realizadas"}: {number(scheduled ? report.summary.scheduledNails : report.summary.performedNails)}.</p>}
        </ChartPanel>
        <ChartPanel title={demandTitle} description={"Ordenados por cantidad de servicios " + (scheduled ? "en citas futuras." : "realizados.")}>
          {demand.length ? <><RankingChart rows={demand} measure="count" title={demandTitle} valueLabel={valueLabel} />
            <RankingTable rows={demand} title={demandTitle} valueLabel={valueLabel} /></>
            : <EmptyChart>No hay servicios {scheduled ? "agendados" : "realizados"} en estas fechas.</EmptyChart>}
        </ChartPanel>
        <ChartPanel title={revenueTitle} description={scheduled ? "Valor base de los servicios en citas futuras." : "Valor final de servicios realizados: base histórica + extras."}>
          {revenue.length ? <><RankingChart rows={revenue} measure="valueCOP" title={revenueTitle} valueLabel={valueLabel} />
            <RankingTable rows={revenue} title={revenueTitle} valueLabel={valueLabel} /></> : <EmptyChart>No hay valor {scheduled ? "agendado" : "realizado"} en este período.</EmptyChart>}
        </ChartPanel>
        <ChartPanel title="Participación por categoría" description={"Porcentaje del valor " + (scheduled ? "agendado" : "realizado") + " que aporta cada categoría."}>
          {report.categories.length ? <><RankingChart rows={report.categories} measure="sharePercent" title="Participación por categoría" valueLabel={valueLabel} />
            <RankingTable rows={report.categories} title="Participación por categoría" valueLabel={valueLabel} share /></> : <EmptyChart>No hay servicios {scheduled ? "agendados" : "realizados"} en este período.</EmptyChart>}
        </ChartPanel>
        <ChartPanel title={teamTitle} description={"Servicios " + (scheduled ? "agendados" : "realizados") + " según su asignación, incluyendo Sin asignar."}
          control={<label className="statistics-measure">Mostrar<select value={teamMeasure} onChange={event => setTeamMeasure(event.target.value as "valueCOP" | "count")}>
            <option value="valueCOP">{valueLabel}</option><option value="count">Cantidad de servicios</option></select></label>}>
          {team.length ? <><RankingChart rows={team} measure={teamMeasure} title={teamTitle} valueLabel={valueLabel} />
            <RankingTable rows={team} title={teamTitle} valueLabel={valueLabel} team /></> : <EmptyChart>No hay servicios {scheduled ? "agendados" : "realizados"} asignados en estas fechas.</EmptyChart>}
        </ChartPanel>
      </div>
      <p className="statistics-footnote">Las tres tarjetas resumen el período y se mantienen al cambiar las gráficas. Total cobrado y Pendiente por cobrar corresponden a servicios realizados en esas fechas.
        El valor final de un servicio puede ser distinto del dinero recibido. Los abonos pendientes de verificación no cuentan como cobrado.</p>
    </>}
  </div>;
}
