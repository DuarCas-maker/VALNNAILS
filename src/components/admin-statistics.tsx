"use client";

import { useMemo, useState, type ReactNode } from "react";
import { DateTime } from "luxon";
import { BarChart3, CalendarDays, ClipboardCheck, TrendingUp, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import type { DataState } from "@/lib/model";
import { money } from "@/lib/format";
import {
  buildStatistics, statisticsPresetRange, validateStatisticsRange,
  type StatisticsGrouping, type StatisticsPreset, type StatisticsReport, type StatisticsRow,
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

function ChartPanel({ title, description, children, control }: {
  title: string; description: string; children: ReactNode; control?: ReactNode;
}) {
  return <section className="admin-panel statistics-panel" aria-label={title}>
    <div className="statistics-panel-heading"><div><h2>{title}</h2><p>{description}</p></div>{control}</div>
    {children}
  </section>;
}

function DailyChart({ report, quantity = false }: { report: StatisticsReport; quantity?: boolean }) {
  const hasActivity = report.summary.scheduledServices > 0 || report.summary.performedServices > 0;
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
      <span><i className="statistics-key scheduled" />Agendado futuro</span>
      <span><i className="statistics-key performed" />Realizado</span>
    </div>
    {hasActivity ? <div className="statistics-chart">
      {quantity ? <BarChart responsive style={{ width: "100%", height: 280 }} data={report.daily}
        margin={{ top: 12, right: 12, bottom: 8, left: 0 }} accessibilityLayer aria-label="Cantidad de servicios por día">
        {common}
        <Bar name="Agendado futuro" dataKey="scheduledCount" fill="var(--statistics-scheduled)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
        <Bar name="Realizado" dataKey="performedCount" fill="var(--primary)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart> : <LineChart responsive style={{ width: "100%", height: 280 }} data={report.daily}
        margin={{ top: 12, right: 12, bottom: 8, left: 0 }} accessibilityLayer aria-label="Valor de servicios en pesos colombianos por día">
        {common}
        <Line name="Agendado futuro" dataKey="scheduledCOP" stroke="var(--statistics-scheduled)" strokeWidth={2.5}
          strokeDasharray="6 4" dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
        <Line name="Realizado" dataKey="performedCOP" stroke="var(--primary)" strokeWidth={2.5}
          dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
      </LineChart>}
    </div> : <EmptyChart>No hay citas futuras ni servicios realizados en estas fechas. Prueba otro período.</EmptyChart>}
    <details className="statistics-data">
      <summary>Ver datos por día</summary>
      <div className="statistics-table-scroll" tabIndex={0} role="region" aria-label={quantity ? "Cantidades diarias" : "Valores diarios"}>
        <table><caption className="sr-only">{quantity ? "Cantidad de servicios por día" : "Valor de servicios por día en COP"}</caption>
          <thead><tr><th scope="col">Día</th><th scope="col" className="number">Agendado futuro</th><th scope="col" className="number">Realizado</th></tr></thead>
          <tbody>{report.daily.map(day => <tr key={day.date}><th scope="row">{shortDate(day.date)}</th>
            <td className="number">{quantity ? number(day.scheduledCount) : money(day.scheduledCOP)}</td>
            <td className="number">{quantity ? number(day.performedCount) : money(day.performedCOP)}</td></tr>)}</tbody>
        </table>
      </div>
    </details>
  </>;
}

function RankingChart({ rows, measure, title }: { rows: StatisticsRow[]; measure: "count" | "valueCOP" | "sharePercent"; title: string }) {
  const format = measure === "count" ? number : measure === "sharePercent" ? percent : money;
  const axisFormat = measure === "valueCOP" ? compactMoney : format;
  return <>
    <div className="statistics-chart">
      <BarChart responsive style={{ width: "100%", height: Math.max(260, Math.min(8, rows.length) * 40 + 40) }}
        data={rows.slice(0, 8)} layout="vertical" margin={{ top: 8, right: 16, bottom: 8, left: 0 }}
        accessibilityLayer aria-label={title}>
        <CartesianGrid horizontal={false} stroke="var(--line)" strokeDasharray="3 5" />
        <XAxis type="number" domain={measure === "sharePercent" ? [0, 100] : [0, "auto"]} tickFormatter={axisFormat}
          tick={tick} tickLine={false} axisLine={false} allowDecimals={measure === "sharePercent"} minTickGap={20} />
        <YAxis type="category" dataKey="label" width={112} tick={tick} tickLine={false} axisLine={false}
          tickFormatter={value => String(value).length > 19 ? String(value).slice(0, 18) + "…" : String(value)} />
        <Tooltip formatter={value => [format(Number(value)), measure === "count" ? "Servicios" : measure === "sharePercent" ? "Participación" : "Valor realizado"]}
          contentStyle={tooltipStyle} isAnimationActive={false} cursor={{ fill: "var(--soft)" }} />
        <Bar dataKey={measure} name={title} fill="var(--primary)" radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false} />
      </BarChart>
    </div>
    {rows.length > 8 && <p className="statistics-chart-note">Se muestran los primeros 8. Consulta la lista completa en los datos.</p>}
  </>;
}

function RankingTable({ rows, title, valueLabel = "Valor realizado", share = false }: {
  rows: StatisticsRow[]; title: string; valueLabel?: string; share?: boolean;
}) {
  const nails = rows.some(row => row.nails > 0);
  return <details className="statistics-data"><summary>Ver todos los datos</summary>
    <div className="statistics-table-scroll" tabIndex={0} role="region" aria-label={title}>
      <table><caption className="sr-only">{title}</caption>
        <thead><tr><th scope="col">{title === "Producción por empleada" ? "Empleada" : "Servicio"}</th>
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
  const [preset, setPreset] = useState<StatisticsPreset | "custom">("month");
  const [customRange, setCustomRange] = useState(() => statisticsPresetRange("month", now));
  const [grouping, setGrouping] = useState<StatisticsGrouping>("category");
  const [teamMeasure, setTeamMeasure] = useState<"valueCOP" | "count">("valueCOP");
  const range = preset === "custom" ? customRange : statisticsPresetRange(preset, now);
  const error = validateStatisticsRange(range);
  const report = useMemo(() => error ? null : buildStatistics(state, { from: range.from, to: range.to }, now),
    [state, range.from, range.to, now, error]);
  const demand = report?.demand[grouping] || [], revenue = report?.revenue[grouping] || [];
  const team = useMemo(() => [...(report?.employees || [])].sort((a, b) => b[teamMeasure] - a[teamMeasure] || a.label.localeCompare(b.label, "es")), [report, teamMeasure]);
  return <div className="statistics-module">
    <section className="admin-panel statistics-filters" aria-label="Filtros de estadísticas">
      <div className="statistics-intro"><span className="eyebrow">EL PULSO DE TU NEGOCIO</span>
        <h2>De la agenda a lo realizado</h2><p>Compara lo que viene con el valor final de las atenciones que ya registraste.</p></div>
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
      <div className="statistics-cards">
        <article className="statistics-card"><span><Wallet size={18} aria-hidden="true" />Valor realizado</span>
          <strong>{money(report.summary.performedCOP)}</strong><small>Base + extras confirmados</small></article>
        <article className="statistics-card"><span><ClipboardCheck size={18} aria-hidden="true" />Atenciones realizadas</span>
          <strong>{number(report.summary.attentions)}</strong><small>{number(report.summary.performedServices)} servicios realizados</small></article>
        <article className="statistics-card"><span><TrendingUp size={18} aria-hidden="true" />Promedio por atención</span>
          <strong>{money(report.summary.averageCOP)}</strong><small>Valor realizado ÷ atenciones</small></article>
        <article className="statistics-card"><span><Wallet size={18} aria-hidden="true" />Saldo pendiente</span>
          <strong>{money(report.summary.balanceCOP)}</strong><small>De las atenciones de este período</small></article>
      </div>
      <div className="statistics-definition"><strong>Cómo leer los datos</strong><p>Agendado: citas confirmadas que aún no comienzan, por su valor base.
        Realizado: atenciones registradas con valor final, incluyendo extras y servicios sin reserva. Las series se consultan por separado.</p></div>
      <div className="statistics-grid">
        <ChartPanel title="Valor de los servicios por día" description="Día en el eje horizontal · valor en pesos colombianos en el vertical.">
          <div className="statistics-highlights"><span>Agendado futuro <strong>{money(report.summary.scheduledCOP)}</strong></span>
            <span>Realizado <strong>{money(report.summary.performedCOP)}</strong></span></div>
          <DailyChart report={report} />
        </ChartPanel>
        <ChartPanel title="Cantidad de servicios por día" description="Cada servicio cuenta una vez, aunque una atención incluya varios.">
          <div className="statistics-highlights"><span>Agendados <strong>{number(report.summary.scheduledServices)}</strong></span>
            <span>Realizados <strong>{number(report.summary.performedServices)}</strong></span></div>
          <DailyChart report={report} quantity />
          {(report.summary.scheduledNails > 0 || report.summary.performedNails > 0) && <p className="statistics-chart-note">Remiendos cuenta como un servicio por atención.
            Uñas: {number(report.summary.scheduledNails)} agendadas y {number(report.summary.performedNails)} realizadas.</p>}
        </ChartPanel>
        <ChartPanel title="Servicios más solicitados" description="Solicitudes por fecha de cita, incluidas las históricas. Excluye canceladas.">
          {demand.length ? <><RankingChart rows={demand} measure="count" title="Servicios más solicitados" />
            <RankingTable rows={demand} title="Servicios más solicitados" valueLabel="Base solicitada" /></>
            : <EmptyChart>No hay solicitudes en estas fechas. Los servicios sin reserva se incluyen en lo realizado.</EmptyChart>}
        </ChartPanel>
        <ChartPanel title="Servicios que más facturan" description="Valor final de servicios realizados: base histórica + extras.">
          {revenue.length ? <><RankingChart rows={revenue} measure="valueCOP" title="Servicios que más facturan" />
            <RankingTable rows={revenue} title="Servicios que más facturan" /></> : <EmptyChart>Cuando registres servicios realizados, verás cuáles aportan más valor.</EmptyChart>}
        </ChartPanel>
        <ChartPanel title="Participación por categoría" description="Porcentaje del valor realizado que aporta cada categoría.">
          {report.categories.length ? <><RankingChart rows={report.categories} measure="sharePercent" title="Participación por categoría" />
            <RankingTable rows={report.categories} title="Participación por categoría" share /></> : <EmptyChart>Aún no hay servicios realizados en este período.</EmptyChart>}
        </ChartPanel>
        <ChartPanel title="Producción por empleada" description="Servicios realizados según su asignación, incluyendo Sin asignar."
          control={<label className="statistics-measure">Mostrar<select value={teamMeasure} onChange={event => setTeamMeasure(event.target.value as "valueCOP" | "count")}>
            <option value="valueCOP">Valor realizado</option><option value="count">Cantidad de servicios</option></select></label>}>
          {team.length ? <><RankingChart rows={team} measure={teamMeasure} title="Producción por empleada" />
            <RankingTable rows={team} title="Producción por empleada" /></> : <EmptyChart>La producción aparecerá al registrar servicios realizados.</EmptyChart>}
        </ChartPanel>
      </div>
      <p className="statistics-footnote">El valor realizado corresponde a los servicios, aunque exista saldo por cobrar. No representa dinero recibido ni utilidad.
        Los abonos pendientes de verificación no reducen el saldo.</p>
    </>}
  </div>;
}
