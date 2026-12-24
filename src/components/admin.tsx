"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { DateTime } from "luxon";
import {
  ArrowUpRight,
  CalendarDays,
  ListTodo,
  ClipboardList,
  Wallet,
  Users,
  SlidersHorizontal,
  Sparkles,
  Link2,
  History,
  RefreshCw,
  Plus,
  Search,
  ChevronRight,
  Copy,
  Check,
  AlertTriangle,
  LogOut,
  X,
  ExternalLink,
  Menu,
  ChartNoAxesCombined,
} from "lucide-react";
import type { AdminData, Appointment, ServiceRecord, Audit } from "@/lib/model";
import { ZONE } from "@/lib/model";
import type { AdminCommand } from "@/lib/validation";
import { duration, localDate, localTime, money } from "@/lib/format";
import { appointmentBase, recordTotals, selectServiceRecords, verifiedDeposits } from "@/lib/finance";
import { appointmentTiming, nextAgendaUpdate, selectAgendaAppointments } from "@/lib/agenda";
import { businessName } from "@/lib/branding";
import { Brand } from "./brand";
import { Dialog } from "./dialog";
import { ReceiptDialog } from "./receipt-dialog";
import { NotificationPanel } from "./notification-panel";
import { NoticeContext } from "./notice-context";
import { RecordDialog } from "./admin-record";
import { AdminCalendar } from "./admin-calendar";
import { PAST_APPOINTMENT_MESSAGE } from "@/lib/appointment-time";
import { appointmentHasStarted, FUTURE_CHECKOUT_MESSAGE } from "@/lib/appointment-checkout";
import { AppointmentActions, AssignmentDialog, GlobalAssignment, ServiceAssignment, RecordPaymentDialog } from "./admin-actions";
import actionStyles from "./admin-actions.module.css";
import { AppointmentForm } from "./admin-appointment";
import { Availability, Catalog, Team } from "./admin-settings";
import type { SaveCommand } from "./admin-types";
import { CatalogWizard, EmployeeCreateDialog, type SaveCatalog } from "./catalog-wizard";
const AdminStatistics = dynamic(() => import("./admin-statistics").then(module => module.AdminStatistics), {
  loading: () => <p className="notice" role="status">Cargando estadísticas…</p>,
});
const navigation = [
  { id: "calendar", label: "Calendario", icon: CalendarDays },
  { id: "agenda", label: "Agendamiento", icon: ListTodo },
  { id: "payments", label: "Abonos", icon: Wallet },
  { id: "records", label: "Servicios realizados", icon: ClipboardList },
  { id: "statistics", label: "Estadísticas", icon: ChartNoAxesCombined },
  { id: "team", label: "Equipo", icon: Users },
  { id: "availability", label: "Disponibilidad", icon: SlidersHorizontal },
  { id: "catalog", label: "Catálogo de servicios", icon: Sparkles },
  { id: "connections", label: "Conexiones", icon: Link2 },
  { id: "history", label: "Historial", icon: History },
];
type RecordTarget = { appointment?: Appointment; existing?: ServiceRecord };
type Action = {
  kind: "cancel" | "reschedule" | "annul";
  id: string;
  start?: string;
};
const mobileQuery = "(max-width: 760px)";
function subscribeMobile(change: () => void) {
  const media = window.matchMedia(mobileQuery); media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}
export function Admin({ initial, initialNow, initialCheckoutOnly = false, initialUnpaidOnly = false }: { initial: AdminData; initialNow: number; initialCheckoutOnly?: boolean; initialUnpaidOnly?: boolean }) {
  const router = useRouter();
  const [now, setNow] = useState(initialNow);
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia(mobileQuery).matches, () => false);
  const sidebar = useRef<HTMLElement>(null);
  const [data, setData] = useState(initial),
    [tab, setTab] = useState(initialUnpaidOnly ? "records" : "agenda"),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState<{
      message: string;
      kind: "success" | "error";
    } | null>(null),

    [search, setSearch] = useState(""),
    [filterDate, setFilterDate] = useState(""),
    [status, setStatus] = useState("upcoming"),
    [checkoutOnly, setCheckoutOnly] = useState(initialCheckoutOnly),
    [unpaidOnly, setUnpaidOnly] = useState(initialUnpaidOnly),
    [catalogOpen, setCatalogOpen] = useState(false),
    [employeeOpen, setEmployeeOpen] = useState(false),
    [booking, setBooking] = useState<{ appointment?: Appointment; start?: string } | null>(null),
    [detail, setDetail] = useState<string | null>(null),
    [assignmentId, setAssignmentId] = useState<string | null>(null),
    [paymentRecordId, setPaymentRecordId] = useState<string | null>(null),
    [record, setRecord] = useState<RecordTarget | null>(null),
    [action, setAction] = useState<Action | null>(null),
    [auditItem, setAuditItem] = useState<Audit | null>(null),
    [receiptId, setReceiptId] = useState<string | null>(null),
    [menu, setMenu] = useState(false);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = window.setTimeout(refresh,
      Math.min(60_000, Math.max(1, nextAgendaUpdate(data.state.appointments, now) - Date.now() + 1)));
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [data.state.appointments, now]);
  useEffect(() => {
    if (!menu || !mobile) return;
    const previous = document.activeElement as HTMLElement | null;
    sidebar.current?.querySelector<HTMLButtonElement>(".mobile-close")?.focus();
    return () => previous?.focus();
  }, [menu, mobile]);
  const state = data.state,
    today = DateTime.fromMillis(now).setZone(ZONE).toISODate(),
    selected = state.appointments.find((a) => a.id === detail),
    assigning = state.appointments.find((a) => a.id === assignmentId),
    receiving = state.records.find((r) => r.id === paymentRecordId);
  async function reload() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin", { cache: "no-store" }),
        result = await response.json();
      if (response.status === 401) {
        router.push("/admin");
        router.refresh();
        return;
      }
      if (!response.ok) throw new Error(result.error?.message);
      setData(result);
    } catch (error) {
      setNotice({
        message:
          (error as Error).message || "No se pudieron actualizar los datos.",
        kind: "error",
      });
    } finally {
      setBusy(false);
    }
  }
  const save: SaveCommand = async (command: AdminCommand) => {
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision: state.revision, command }),
        }),
        result = await response.json();
      if (!response.ok) {
        if (response.status === 409) await reload();
        throw new Error(result.error?.message || "No se pudo guardar.");
      }
      setData({ ...data, state: result.state });
      setNotice({ message: "Cambios guardados.", kind: "success" });
      return true;
    } catch (error) {
      setNotice({ message: (error as Error).message, kind: "error" });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const saveCatalog: SaveCatalog = async (command, photo) => {
    setBusy(true); setNotice(null);
    try {
      const body = new FormData();
      body.set("data", JSON.stringify({ revision: state.revision, command }));
      if (photo) body.set("photo", photo);
      const response = await fetch("/api/admin/catalog", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409) await reload();
        throw new Error(result.error?.message || "No se pudo crear el servicio.");
      }
      setData({ ...data, state: result.state });
      setNotice({ message: "Servicio creado en el catálogo.", kind: "success" });
      return true;
    } catch (error) {
      setNotice({ message: error instanceof TypeError ? "No se pudo contactar con el servidor. Revisa tu conexión y vuelve a intentar; tus datos siguen en el formulario." : (error as Error).message, kind: "error" });
      return false;
    }
    finally { setBusy(false); }
  };
  async function googleAction(path: string) {
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch(path, { method: "POST" }),
        result = await response.json();
      if (!response.ok) throw new Error(result.error?.message);
      await reload();
      setNotice({ message: "Conexión actualizada.", kind: "success" });
    } catch (error) {
      setNotice({
        message: (error as Error).message || "Revisa la conexión con Google.",
        kind: "error",
      });
    } finally {
      setBusy(false);
    }
  }
  function openRecord(value: RecordTarget) {
    setNotice(null);
    setDetail(null);
    setRecord(value);
  }
  const upcoming = state.appointments.filter((a) => a.status === "confirmed"),
    unassigned = upcoming
      .flatMap((a) => a.lines)
      .filter((l) => !l.employeeId).length,
    pending = state.payments.filter((p) => p.status === "pending");
  const appointments = selectAgendaAppointments(state.appointments,
    { status, date: filterDate, search, checkoutOnly }, now);
  const records = selectServiceRecords(state, unpaidOnly);

  return (
    <NoticeContext.Provider value={notice}>
      <div className="admin-app">
        {menu && mobile && <button type="button" className="admin-menu-backdrop" aria-hidden="true" tabIndex={-1} onClick={() => setMenu(false)} />}
        <aside ref={sidebar} inert={mobile && !menu} className={"admin-sidebar" + (menu ? " mobile-open" : "")} onKeyDown={e => {
          if (!mobile || !menu) return;
          if (e.key === "Escape") { setMenu(false); return; }
          if (e.key !== "Tab") return;
          const targets = Array.from(sidebar.current!.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]'));
          const first = targets[0], last = targets[targets.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
        }}>
          <Brand name={state.settings.name} small />
          <button
            className="icon-button mobile-close"
            aria-label="Cerrar menú"
            onClick={() => setMenu(false)}
          >
            <X size={20} />
          </button>
          <nav aria-label="Administración">
            {navigation.map((item) => (
              <button
                key={item.id}
                aria-current={tab === item.id ? "page" : undefined}
                className={tab === item.id ? "active" : ""}
                onClick={() => {
                  setTab(item.id);
                  setMenu(false);
                  setNotice(null);
                }}
              >
                <item.icon size={19} strokeWidth={1.6} />
                {item.label}
                {item.id === "payments" && pending.length > 0 && (
                  <span className="nav-count">{pending.length}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="sidebar-public">
            <span className="eyebrow">ENLACE DE RESERVAS</span>
            <button
              className="button secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    window.location.origin + "/",
                  );
                  setNotice({
                    message: "Enlace de reservas copiado.",
                    kind: "success",
                  });
                } catch {
                  setNotice({
                    message:
                      "Abre el formulario y copia la dirección del navegador.",
                    kind: "error",
                  });
                }
              }}
            >
              <Copy size={15} /> Copiar enlace
            </button>
            <Link href="/" target="_blank">
              Ver formulario <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="admin-account">
            <span className="avatar small">A</span>
            <div>
              <strong>Administradora</strong>
              <small>
                {data.demo ? "Demostración local" : "Cuenta autorizada"}
              </small>
            </div>
            <form method="post" action="/api/auth/logout">
              <button
                type="submit"
                className="icon-button"
                aria-label="Cerrar sesión"
              >
                <LogOut size={17} />
              </button>
            </form>
          </div>
        </aside>
        <div className="admin-workspace" inert={menu && mobile}>
          {data.demo && (
            <div className="demo-banner">
              Demostración local · Agenda y archivos de prueba, sin conexión a
              Google
            </div>
          )}
          <header className="admin-header">
            <div>
              <button
                className="icon-button mobile-menu"
                aria-label="Abrir menú"
                onClick={() => setMenu(true)}
              >
                <Menu size={23} />
              </button>
              <span className="breadcrumb">
                Tu negocio <ChevronRight size={13} />{" "}
                {navigation.find((n) => n.id === tab)?.label}
              </span>
            </div>
            <div className="admin-header-right">
              <span
                className={"connection-dot" + (data.connected ? " online" : "")}
              />
              <span>
                {data.demo
                  ? "Modo demostración"
                  : data.connected
                    ? "Google conectado"
                    : "Conexión pendiente"}
              </span>
              <button
                className="icon-button"
                aria-label="Actualizar datos"
                disabled={busy}
                onClick={() => void reload()}
              >
                <RefreshCw size={17} className={busy ? "spinning" : ""} />
              </button>
            </div>
          </header>
          <main className="admin-main">
            <div className="admin-welcome">
              <div>
                <span className="eyebrow">
                  {DateTime.now()
                    .setZone(ZONE)
                    .setLocale("es")
                    .toFormat("cccc, d 'de' LLLL")}
                </span>
                <h1>
                  {tab === "agenda"
                    ? "Agendamiento"
                    : navigation.find((n) => n.id === tab)?.label}
                </h1>
              </div>
              {["agenda", "calendar", "records", "team", "catalog"].includes(tab) && <button
                className="button"
                onClick={() => {
                  setNotice(null);
                  if (tab === "agenda" || tab === "calendar") setBooking({});
                  else if (tab === "records") openRecord({});
                  else if (tab === "team") setEmployeeOpen(true);
                  else if (tab === "catalog") setCatalogOpen(true);
                }}
                disabled={busy || !data.connected}
              >
                <Plus size={17} /> {tab === "agenda" || tab === "calendar" ? "Registrar agendamiento" : tab === "team" ? "Añadir empleado" : tab === "catalog" ? "Registrar nuevo servicio" : "Registrar servicio"}
              </button>}
            </div>
            {(!data.connected || state.syncError || data.pending) && (
              <div className="notice integration-notice">
                <AlertTriangle size={20} />
                <span>
                  {data.pending
                    ? "Hay una operación pendiente de recuperación. Sincroniza antes de continuar."
                    : state.syncError ||
                      "Conecta Google y prepara tu espacio antes de activar reservas."}
                </span>
                <button
                  className="text-button"
                  onClick={() => setTab("connections")}
                >
                  Revisar conexión <ArrowUpRight size={14} />
                </button>
              </div>
            )}
            {tab === "agenda" && (
              <>
                <div className="stats-grid">
                  <Stat
                    label="Citas de hoy"
                    value={
                      upcoming.filter(
                        (a) =>
                          DateTime.fromISO(a.start)
                            .setZone(ZONE)
                            .toISODate() === today,
                      ).length
                    }
                    icon={<CalendarDays size={21} />}
                  />
                  <Stat
                    label="Servicios por asignar"
                    value={unassigned}
                    icon={<Users size={21} />}
                  />
                  <Stat
                    label="Abonos por verificar"
                    value={pending.length}
                    icon={<Wallet size={21} />}
                  />
                </div>
                <section className="admin-panel agenda-panel">
                  <div className={"section-title " + actionStyles.agendaHeading}>
                    <div>
                      <h2>{status === "upcoming" ? "Citas por gestionar" : "Citas"}</h2>
                    </div>
                    <div className={actionStyles.headingActions}>
                      <span className="tag neutral">{appointments.length} citas</span>
                      {status === "upcoming" && <button type="button"
                        className={"button" + (checkoutOnly ? "" : " secondary")}
                        aria-pressed={checkoutOnly} onClick={() => setCheckoutOnly(value => !value)}>
                        {checkoutOnly ? <Check size={16} /> : <Wallet size={16} />}
                        Listas para terminar la gestión
                      </button>}
                    </div>
                  </div>
                  <div className="agenda-toolbar">
                    <label className="search-field">
                      <Search size={17} />
                      <input
                        aria-label="Buscar citas"
                        placeholder="Nombre, teléfono o servicio"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </label>
                    <label className="sr-only" htmlFor="filter-date">
                      Filtrar por fecha
                    </label>
                    <input
                      id="filter-date"
                      type="date"
                      value={filterDate}
                      onChange={(e) => setFilterDate(e.target.value)}
                    />
                    <select
                      aria-label="Estado de citas"
                      value={status}
                      onChange={(e) => { setStatus(e.target.value); setCheckoutOnly(false); }}
                    >
                      <option value="upcoming">Confirmadas</option>
                      <option value="all">Todas las citas</option>
                      <option value="completed">Atendidas</option>
                      <option value="cancelled">Canceladas</option>
                    </select>
                    {filterDate && (
                      <button
                        className="icon-button"
                        aria-label="Quitar filtro de fecha"
                        onClick={() => setFilterDate("")}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                  <div className="table-scroll agenda-list-scroll">
                    <table className="agenda-table">
                      <thead>
                        <tr>
                          <th>Hora y fecha</th>
                          <th>Clienta</th>
                          <th>Servicios</th>
                          <th className="number">Total base</th>
                          <th>Equipo</th>
                          <th>Estado</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {appointments.map((a) => (
                          <tr key={a.id}>
                            <td>
                              <strong className="appointment-time">
                                {localTime(a.start)}
                              </strong>
                              <small>{localDate(a.start)}</small>
                              {a.status === "confirmed" && <small className="appointment-timing">{appointmentTiming(a, now)}</small>}
                            </td>
                            <td>
                              <span className="customer-name">
                                <span className="avatar small">
                                  {a.name.slice(0, 1).toUpperCase()}
                                </span>
                                <span>
                                  <strong>{a.name}</strong>
                                  <small>{a.phone}</small>
                                </span>
                              </span>
                            </td>
                            <td>
                              <strong>
                                {a.lines
                                  .map((l) => l.category)
                                  .filter((v, i, list) => list.indexOf(v) === i)
                                  .join(" + ")}
                              </strong>
                              <small>
                                {duration(
                                  a.lines.reduce(
                                    (n, l) => n + l.durationMin,
                                    0,
                                  ),
                                )}{" "}
                                · {a.lines.length} {a.lines.length === 1 ? "servicio" : "servicios"}
                              </small>
                            </td>
                            <td className="number agenda-total"><strong>{money(appointmentBase(a))}</strong></td>
                            <td>
                              {a.lines.every((l) => l.employeeId) ? (
                                <span className="tag neutral">Asignado</span>
                              ) : (
                                <span className="tag warning">Por asignar</span>
                              )}
                            </td>
                            <td>
                              <Status status={a.status} />
                              {a.conflicts.length > 0 && (
                                <span className="conflict-label">
                                  <AlertTriangle size={13} /> Revisar conflicto
                                </span>
                              )}
                            </td>
                            <td>
                              <AppointmentActions appointment={a} now={now} busy={busy} connected={data.connected}
                                onAssign={() => { setNotice(null); setAssignmentId(a.id); }}
                                onCheckout={() => openRecord({ appointment: a })}
                                onReschedule={() => { setNotice(null); setAction({ kind: "reschedule", id: a.id, start: a.start }); }}
                                onDetails={() => { setNotice(null); setDetail(a.id); }} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {!appointments.length && (
                    <Empty
                      icon={<CalendarDays size={32} strokeWidth={1.3} />}
                      title={checkoutOnly ? "No hay citas listas para terminar la gestión" : "No hay citas para mostrar"}
                      text={checkoutOnly ? "Desactiva el filtro para volver a ver todos los agendamientos." : "Comparte tu enlace de reservas. Las citas aparecerán aquí cuando tus clientas agenden."}
                    />
                  )}
                </section>
              </>
            )}
            {tab === "calendar" && (
              <AdminCalendar state={state} busy={busy || !data.connected} onOpen={a => { setNotice(null); setDetail(a.id); }} onCreate={start => { setNotice(null); setBooking({ start }); }} />
            )}
            {tab === "records" && (
              <section className="admin-panel">
                <div className={"section-title " + actionStyles.agendaHeading}>
                  <div>
                    <h2>Registros</h2>
                    <p>{unpaidOnly ? "Atenciones realizadas de todas las fechas con saldo pendiente." : "Base + extra = total a cobrar."}</p>
                  </div>
                  <div className={actionStyles.headingActions}>
                    <span className="tag neutral">{records.length} registros</span>
                    <button type="button" className={"button" + (unpaidOnly ? "" : " secondary")}
                      aria-pressed={unpaidOnly} onClick={() => setUnpaidOnly(value => !value)}>
                      {unpaidOnly ? <Check size={16} /> : <Wallet size={16} />} Pendientes de pago
                    </button>
                  </div>
                </div>
                <div className={"table-scroll " + actionStyles.recordScroll}>
                  <table className={"records-table " + actionStyles.recordTable}>
                    <thead>
                      <tr>
                        <th>Fecha y clienta</th>
                        <th>Servicios</th>
                        <th className="number">Base</th>
                        <th className="number">Extra</th>
                        <th className="number">Total a cobrar</th>
                        <th className="number">Recibido</th>
                        <th className="number">Saldo</th>
                        <th>Estado</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {records.map((r) => {
                        const totals = recordTotals(state, r),
                          base = r.lines.reduce((sum, l) => sum + l.baseCOP, 0),
                          extra = r.lines.reduce((sum, l) => sum + l.extraCOP, 0);
                        return (
                          <tr
                            className={
                              r.status === "annulled" ? "annulled" : ""
                            }
                            key={r.id}
                          >
                            <td>
                              <strong>{r.name}</strong>
                              <small>
                                {r.date.split("-").reverse().join("/")}
                              </small>
                            </td>
                            <td data-label="Servicios">
                              {r.lines.map((l) => (
                                <small key={l.id}>
                                  {l.category} · {l.name}
                                </small>
                              ))}
                            </td>
                            <td className="number" data-label="Base">{money(base)}</td>
                            <td className="number" data-label="Extra">{money(extra)}</td>
                            <td className="number" data-label="Total a cobrar">{money(totals.total)}</td>
                            <td className="number" data-label="Recibido">{money(totals.paid)}</td>
                            <td className="number" data-label="Saldo">
                              {money(totals.balance)}
                              {totals.credit > 0 && (
                                <small>A favor {money(totals.credit)}</small>
                              )}
                            </td>
                            <td data-label="Estado">
                              <span
                                className={
                                  "tag " +
                                  (r.status === "annulled"
                                    ? "neutral"
                                    : totals.settled
                                      ? "success"
                                      : "warning")
                                }
                              >
                                {r.status === "annulled"
                                  ? "Anulado"
                                  : totals.settled
                                    ? "Pagado"
                                    : "Pendiente de pago"}
                              </span>
                            </td>
                            <td>
                              <div className={actionStyles.recordActions}>
                                {r.status === "active" && totals.balance > 0 && <button
                                  type="button" className="button" disabled={busy || !data.connected}
                                  aria-label={"Registrar pago de " + r.name}
                                  onClick={() => { setNotice(null); setPaymentRecordId(r.id); }}>
                                  <Wallet size={16} /> Registrar pago
                                </button>}
                                <div className={actionStyles.recordCorrections}>
                                <button
                                  className="text-button"
                                  disabled={r.status === "annulled" || busy}
                                  onClick={() => openRecord({ existing: r })}
                                >
                                  Editar valores
                                </button>
                                <button
                                  className="text-button danger-text"
                                  disabled={r.status === "annulled" || busy}
                                  onClick={() => {
                                    setNotice(null);
                                    setAction({ kind: "annul", id: r.id });
                                  }}
                                >
                                  Anular
                                </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {!records.length && (
                  <Empty
                    icon={<ClipboardList size={32} strokeWidth={1.3} />}
                    title={unpaidOnly ? "No hay atenciones pendientes de pago" : "Cada servicio merece quedar registrado."}
                    text={unpaidOnly ? "Desactiva el filtro para ver todos los servicios realizados." : "Registra una visita desde su cita o utiliza “Registrar servicio” para una atención sin reserva."}
                  />
                )}
              </section>
            )}
            {tab === "payments" && (
              <section className="admin-panel">
                <div className="section-title">
                  <div>
                    <h2>Abonos y comprobantes</h2>
                    <p>
                      Solo los abonos que verificas se descuentan del saldo.
                    </p>
                  </div>
                  <span className="tag warning">
                    {pending.length} por verificar
                  </span>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Clienta</th>
                        <th>Fecha</th>
                        <th className="number">Abono</th>
                        <th>Comprobante</th>
                        <th>Estado</th>
                        <th>Verificación</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...state.payments].reverse().map((p) => (
                        <tr key={p.id}>
                          <td>
                            <strong>
                              {state.appointments.find(
                                (a) => a.id === p.appointmentId,
                              )?.name ||
                                state.records.find((r) => r.id === p.recordId)
                                  ?.name ||
                                "Registro"}
                            </strong>
                          </td>
                          <td>{localDate(p.createdAt)}</td>
                          <td className="number">{money(p.amountCOP)}</td>
                          <td>
                            {p.receiptId ? (
                              <button
                                type="button"
                                className="text-button"
                                onClick={() => setReceiptId(p.receiptId)}
                              >
                                Ver imagen <ExternalLink size={13} />
                              </button>
                            ) : (
                              "Sin imagen"
                            )}
                          </td>
                          <td>
                            <span
                              className={
                                "tag " +
                                (p.status === "verified"
                                  ? "success"
                                  : p.status === "rejected"
                                    ? "neutral"
                                    : "warning")
                              }
                            >
                              {p.status === "verified"
                                ? "Verificado"
                                : p.status === "rejected"
                                  ? "Rechazado"
                                  : "Por verificar"}
                            </span>
                          </td>
                          <td>
                            <div className="row-actions">
                              {p.status !== "verified" && (
                                <button
                                  className="text-button"
                                  disabled={busy}
                                  onClick={() =>
                                    void save({
                                      type: "payment",
                                      id: p.id,
                                      status: "verified",
                                    })
                                  }
                                >
                                  <Check size={14} /> Verificar
                                </button>
                              )}
                              {p.status !== "rejected" && (
                                <button
                                  className="text-button danger-text"
                                  disabled={busy}
                                  onClick={() =>
                                    void save({
                                      type: "payment",
                                      id: p.id,
                                      status: "rejected",
                                    })
                                  }
                                >
                                  Rechazar
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!state.payments.length && (
                  <Empty
                    icon={<Wallet size={32} strokeWidth={1.3} />}
                    title="Los abonos aparecerán aquí."
                    text="Cuando una clienta declare un abono, podrás revisar su comprobante y verificarlo."
                  />
                )}
              </section>
            )}
            {tab === "statistics" && <AdminStatistics state={state} now={now} />}
            {tab === "team" && <Team state={state} onSave={save} busy={busy} />}
            {tab === "availability" && (
              <Availability
                key={"availability-" + state.revision}
                initial={state.settings}
                onSave={save}
                busy={busy}
              />
            )}
            {tab === "catalog" && (
              <Catalog state={state} onSave={save} busy={busy} />
            )}
            {tab === "connections" && (
              <Connections
                data={data}
                onSave={save}
                busy={busy}
                action={googleAction}
              />
            )}
            {tab === "history" && (
              <section className="admin-panel">
                <div className="section-title">
                  <div>
                    <h2>Historial de cambios</h2>
                    <p>
                      Un registro de cada corrección, asignación y movimiento.
                    </p>
                  </div>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Fecha y hora</th>
                        <th>Registro</th>
                        <th>Cambio</th>
                        <th>Origen</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {[...state.audit].reverse().map((a) => (
                        <tr key={a.id}>
                          <td>
                            {localDate(a.at)}
                            <small>{localTime(a.at)}</small>
                          </td>
                          <td>{a.entity}</td>
                          <td>{a.action}</td>
                          <td>
                            {a.actor === "Formulario público" ||
                            a.actor === "Google Calendar"
                              ? a.actor
                              : "Administración"}
                          </td>
                          <td>
                            <button
                              className="text-button"
                              onClick={() => setAuditItem(a)}
                            >
                              Ver detalle
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!state.audit.length && (
                  <Empty
                    icon={<History size={32} strokeWidth={1.3} />}
                    title="Aquí empieza la historia de tu agenda."
                    text="Los cambios que guardes se conservarán para que puedas consultarlos."
                  />
                )}
              </section>
            )}
            <footer className="admin-footer">
              VALNNAILS · Administración
              <span>Hora de Colombia · COP</span>
            </footer>
          </main>
        </div>
        {notice && (
          <div
            className={"toast " + notice.kind}
            role={notice.kind === "error" ? "alert" : "status"}
          >
            {notice.kind === "error" ? (
              <AlertTriangle size={18} />
            ) : (
              <Check size={18} />
            )}
            <span>{notice.message}</span>
            <button
              className="icon-button"
              aria-label="Cerrar aviso"
              onClick={() => setNotice(null)}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {booking && <AppointmentForm state={state} appointment={booking.appointment} start={booking.start} busy={busy} onSave={save} onClose={() => setBooking(null)} />}
        {receiptId && <ReceiptDialog key={receiptId} id={receiptId} onClose={() => setReceiptId(null)} />}
        {assigning && <AssignmentDialog key={assigning.id} appointment={assigning} state={state} save={save}
          busy={busy} onClose={() => setAssignmentId(null)} />}
        {receiving && <RecordPaymentDialog key={receiving.id} record={receiving} state={state} save={save}
          busy={busy} onClose={() => setPaymentRecordId(null)} />}
        {catalogOpen && <CatalogWizard state={state} busy={busy} onSave={saveCatalog} onClose={() => setCatalogOpen(false)} />}
        {employeeOpen && <EmployeeCreateDialog busy={busy} onSave={save} onClose={() => setEmployeeOpen(false)} />}
        {selected && (
          <AppointmentDialog
            appointment={selected}
            data={data}
            now={now}
            busy={busy}
            save={save}
            onClose={() => setDetail(null)}
            onEdit={() => { setNotice(null); setDetail(null); setBooking({ appointment: selected }); }}
            onRecord={() => openRecord({ appointment: selected })}
            onAction={(kind) => {
              setNotice(null);
              setDetail(null);
              setAction({ kind, id: selected.id, start: selected.start });
            }}
          />
        )}
        {record && (
          <RecordDialog
            state={state}
            appointment={record.appointment}
            existing={record.existing}
            onClose={() => setRecord(null)}
            onSave={save}
            busy={busy}
          />
        )}
        {action && (
          <ActionDialog
            action={action}
            save={save}
            busy={busy}
            onClose={() => setAction(null)}
          />
        )}
        {auditItem && (
          <Dialog
            title="Detalle del cambio"
            onClose={() => setAuditItem(null)}
            wide
          >
            <p>
              <strong>{auditItem.action}</strong> · {localDate(auditItem.at)}{" "}
              {localTime(auditItem.at)}
            </p>
            <div className="audit-details">
              <section>
                <h3>Antes</h3>
                <pre>{pretty(auditItem.before)}</pre>
              </section>
              <section>
                <h3>Después</h3>
                <pre>{pretty(auditItem.after)}</pre>
              </section>
            </div>
          </Dialog>
        )}
      </div>
    </NoticeContext.Provider>
  );
}
function pretty(value: string) {
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}
function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="stat">
      <div>
        <span>{label}</span>
        <strong>{String(value).padStart(2, "0")}</strong>
      </div>
      <span className="stat-icon">{icon}</span>
    </div>
  );
}
function Empty({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="empty-state">
      <span>{icon}</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
function Status({ status }: { status: Appointment["status"] }) {
  return (
    <span className={"tag " + (status === "confirmed" ? "success" : "neutral")}>
      {status === "confirmed"
        ? "Confirmada"
        : status === "cancelled"
          ? "Cancelada"
          : "Atendida"}
    </span>
  );
}
function AppointmentDialog({
  appointment: a,
  data,
  now,
  busy,
  save,
  onClose,
  onRecord,
  onEdit,
  onAction,
}: {
  appointment: Appointment;
  data: AdminData;
  now: number;
  busy: boolean;
  save: SaveCommand;
  onClose: () => void;
  onRecord: () => void;
  onEdit: () => void;
  onAction: (kind: "cancel" | "reschedule") => void;
}) {
  return (
    <Dialog title="Detalle de la cita" onClose={onClose} wide preventClose={busy}>
      <div className="appointment-detail-heading">
        <span className="avatar">{a.name.slice(0, 1).toUpperCase()}</span>
        <div>
          <h3>{a.name}</h3>
          <a
            href={"https://wa.me/" + a.phone.replace(/\D/g, "")}
            target="_blank"
            rel="noreferrer"
          >
            {a.phone} <ArrowUpRight size={13} />
          </a>
          {a.email && <p className="appointment-email">Correo: {a.email}</p>}
        </div>
        <Status status={a.status} />
      </div>
      <div className="detail-date">
        <CalendarDays size={18} />
        <strong>{localDate(a.start)}</strong>
        <span>
          {localTime(a.start)} – {localTime(a.end)}
        </span>
      </div>
      {a.conflicts.length > 0 && (
        <div className="notice">
          <AlertTriangle size={18} />
          <span>{a.conflicts.join(" · ")}</span>
        </div>
      )}
      {a.status === "confirmed" && <GlobalAssignment appointment={a} state={data.state} save={save} busy={busy} />}
      <div className="table-scroll appointment-detail-table">
        <table>
          <thead>
            <tr>
              <th>Servicio</th>
              <th>Horario estimado</th>
              <th>Base</th>
              <th>Empleado</th>
            </tr>
          </thead>
          <tbody>
            {a.lines.map((line, index) => {
              const from = DateTime.fromISO(a.start).plus({
                minutes: a.lines
                  .slice(0, index)
                  .reduce((sum, item) => sum + item.durationMin, 0),
              });
              const until = from.plus({ minutes: line.durationMin });
              return (
                <tr key={line.id}>
                  <td>
                    <strong>{line.category}</strong>
                    <small>{line.name}</small>
                  </td>
                  <td>
                    {from.toFormat("HH:mm")} – {until.toFormat("HH:mm")}
                  </td>
                  <td>{money(line.baseCOP)}</td>
                  <td>
                    <ServiceAssignment appointment={a} line={line} state={data.state} save={save} busy={busy} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="detail-deposit">
        Abonos verificados:{" "}
        <strong>{money(verifiedDeposits(data.state, a.id))}</strong>
      </p>
      <div className="modal-actions wrap">
        <button className="button secondary" disabled={busy || a.status !== "confirmed"} onClick={onEdit}>Editar agendamiento</button>
        <button
          className="text-button danger-text"
          disabled={busy || a.status !== "confirmed"}
          onClick={() => onAction("cancel")}
        >
          Cancelar cita
        </button>
        <button
          className="button secondary"
          disabled={busy || a.status !== "confirmed"}
          onClick={() => onAction("reschedule")}
        >
          Reagendar
        </button>
        <button
          className="button"
          disabled={busy || a.status !== "confirmed" || !appointmentHasStarted(a, now)}
          aria-describedby={!appointmentHasStarted(a, now) ? "detail-checkout-help" : undefined}
          onClick={onRecord}
        >
          <ClipboardList size={16} /> Terminar gestión
        </button>
      </div>
      {a.status === "confirmed" && !appointmentHasStarted(a, now) && <p className="muted" id="detail-checkout-help">{FUTURE_CHECKOUT_MESSAGE}</p>}
    </Dialog>
  );
}
function ActionDialog({
  action,
  save,
  busy,
  onClose,
}: {
  action: Action;
  save: SaveCommand;
  busy: boolean;
  onClose: () => void;
}) {
  const [error, setError] = useState("");
  const [reason, setReason] = useState(""),
    [start, setStart] = useState(
      action.start
        ? DateTime.fromISO(action.start)
            .setZone(ZONE)
            .toFormat("yyyy-MM-dd'T'HH:mm")
        : "",
    );
  return (
    <Dialog
      title={
        action.kind === "reschedule"
          ? "Reagendar cita"
          : action.kind === "cancel"
            ? "Cancelar cita"
            : "Anular registro"
      }
      onClose={onClose}
      preventClose={busy}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setError("");
          if (
            action.kind === "reschedule" &&
            DateTime.fromISO(start, { zone: ZONE }).toMillis() < DateTime.now().toMillis()
          ) {
            setError(PAST_APPOINTMENT_MESSAGE);
            return;
          }
          const command: AdminCommand =
            action.kind === "reschedule"
              ? {
                  type: "reschedule",
                  id: action.id,
                  start: DateTime.fromISO(start, { zone: ZONE }).toISO() || "",
                  reason,
                }
              : { type: action.kind, id: action.id, reason };
          if (await save(command)) onClose();
        }}
      >
        {action.kind === "reschedule" && (
          <p className="muted">Cambiarás la fecha y hora de esta cita completa, con todos sus servicios. Se actualizará su evento de Google Calendar.</p>
        )}
        {action.kind === "reschedule" && (
          <label className="field">
            Nuevo día y hora · Colombia
            <input
              type="datetime-local"
              step={60}
              disabled={busy}
              aria-describedby="reschedule-past-help"
              required
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
        )}
        {action.kind === "reschedule" && (
          <p className="muted" id="reschedule-past-help">
            {PAST_APPOINTMENT_MESSAGE}
          </p>
        )}
        {error && <p className="error-message" role="alert">{error}</p>}
        <p className="muted">
          El movimiento quedará registrado en el historial.
        </p>
        <label className="field">
          Motivo
          <input
            required
            disabled={busy}
            minLength={3}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Escribe el motivo"
          />
        </label>
        <div className="modal-actions">
          <button type="button" className="button secondary" disabled={busy} onClick={onClose}>
            Volver
          </button>
          <button className="button" disabled={busy}>
            {busy ? "Guardando…" : "Confirmar cambio"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
function Connections({
  data,
  onSave,
  busy,
  action,
}: {
  data: AdminData;
  onSave: SaveCommand;
  busy: boolean;
  action: (path: string) => Promise<void>;
}) {
  const [name, setName] = useState(businessName(data.state.settings.name));
  const useSupabase = data.connections?.storage === "supabase";
  const calendarCreated = !!data.connections?.calendarCreated;
  return (
    <div className="connections-layout">
      <NotificationPanel appointments={data.state.appointments} />
      <section className="admin-panel">
        <span className="connection-symbol">
          <Link2 size={25} />
        </span>
        <h2>
          {data.demo
            ? "Estás en una demostración"
            : useSupabase ? "Calendar y Supabase" : "Tu agenda, conectada con Google"}
        </h2>
        <p>
          {data.demo
            ? "Los datos y comprobantes se guardan únicamente en este equipo. Las acciones de esta demo no crean recursos en Google."
            : useSupabase
              ? "Google administra el calendario. Supabase guarda los datos y comprobantes privados."
              : "El calendario, los registros y los comprobantes se administran desde una sola cuenta personal."}
        </p>
        <div className="connection-items">
          <div>
            <CalendarDays size={20} />
            <span>
              <strong>Google Calendar</strong>
              <small>
                Calendario separado y sincronización en ambos sentidos
              </small>
            </span>
          </div>
          <div>
            <ClipboardList size={20} />
            <span>
              <strong>{useSupabase ? "Supabase" : "Google Sheets"}</strong>
              <small>{useSupabase ? (data.connections?.supabaseReady ? "Datos conectados y comprobados" : "Conexión de datos pendiente") : "Registros, servicios, empleados e historial"}</small>
            </span>
          </div>
          <div>
            <Wallet size={20} />
            <span>
              <strong>Comprobantes privados</strong>
              <small>{useSupabase ? (data.connections?.supabaseReady ? "Storage privado comprobado" : "Storage privado de Supabase · pendiente") : "Imágenes disponibles solo para administración"}</small>
            </span>
          </div>
        </div>
        {!data.demo && (
          <div className="connection-actions">
            <a className="button secondary" href="/api/auth/google">
              Volver a conectar Google
            </a>
            <button
              className="button"
              disabled={busy || (useSupabase ? calendarCreated : data.connected)}
              onClick={() => void action("/api/google/setup")}
            >
              {useSupabase ? "Preparar calendario VALNNAILS" : "Preparar calendario y registros"}
            </button>
            <button
              className="button secondary"
              disabled={busy || (useSupabase ? !calendarCreated : !data.connected)}
              onClick={() => void action(useSupabase ? "/api/google/verify" : "/api/google/sync")}
            >
              <RefreshCw size={16} /> {useSupabase ? "Comprobar calendario" : "Sincronizar ahora"}
            </button>
            {useSupabase && (
              <button className="button secondary"
                disabled={busy || !data.connections?.supabaseConfigured}
                onClick={() => void action("/api/supabase/verify")}>
                <RefreshCw size={16} /> Comprobar Supabase
              </button>
            )}
          </div>
        )}
        {data.links && (
          <div className="external-links">
            {data.links.calendar && (
            <a href={data.links.calendar} target="_blank" rel="noreferrer">
              Abrir Google Calendar <ExternalLink size={14} />
            </a>
            )}
            {data.links.sheet && !useSupabase && (
            <a href={data.links.sheet} target="_blank" rel="noreferrer">
              Abrir Google Sheets <ExternalLink size={14} />
            </a>
            )}
          </div>
        )}
        <p className="muted">
          {useSupabase ? "Última comprobación de Calendar: " : "Última sincronización: "}
          {useSupabase ? (data.connections?.calendarVerifiedAt
            ? localDate(data.connections.calendarVerifiedAt) + " · " + localTime(data.connections.calendarVerifiedAt)
            : "Pendiente") : data.state.lastSyncAt
            ? localDate(data.state.lastSyncAt) +
              " · " +
              localTime(data.state.lastSyncAt)
            : "Aún no registrada"}
        </p>
        {useSupabase && (
          <p className="muted">
            Última comprobación de Supabase: {data.connections?.supabaseVerifiedAt
              ? localDate(data.connections.supabaseVerifiedAt) + " · " + localTime(data.connections.supabaseVerifiedAt)
              : "Pendiente"}
          </p>
        )}
      </section>
      <section className="admin-panel">
        <h2>Nombre del negocio</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSave({
              type: "settings",
              settings: { ...data.state.settings, name },
            });
          }}
        >
          <label className="field">
            Nombre que verán tus clientas
            <input
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <button
            className="button secondary"
            disabled={busy || !data.connected}
          >
            Guardar nombre
          </button>
        </form>
      </section>
    </div>
  );
}
