"use client";
import { useEffect, useState } from "react";
import { Mail, RefreshCw } from "lucide-react";
import type { MailJob, NotificationStatus } from "@/lib/notification-status";
import { localDate, localTime } from "@/lib/format";
import { Dialog } from "./dialog";
import type { Appointment } from "@/lib/model";

export function NotificationPanel({ appointments }: { appointments: Pick<Appointment, "id" | "name">[] }) {
  const [status, setStatus] = useState<NotificationStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<MailJob | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [testRecipient, setTestRecipient] = useState("");
  const [testKey, setTestKey] = useState<string | null>(null);
  const [testNotice, setTestNotice] = useState("");
  const [testKind, setTestKind] = useState<"report" | "confirmation">("report");

  async function load() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/notifications", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "No se pudo consultar el estado de los correos.");
      setStatus(result);
    } catch (failure) { setError((failure as Error).message); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    let active = true;
    void fetch("/api/admin/notifications", { cache: "no-store" }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "No se pudo consultar el estado de los correos.");
      if (active) setStatus(result);
    }).catch(failure => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);
  async function retry(job: MailJob, acknowledgeDuplicateRisk = false) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/notifications", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: job.id, acknowledgeDuplicateRisk }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "No se pudo reintentar el correo.");
      setReview(null); setAcknowledged(false);
      await load();
    } catch (failure) { setError((failure as Error).message); }
    finally { setBusy(false); }
  }
  async function sendTest(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(""); setTestNotice("");
    const key = testKey || crypto.randomUUID();
    setTestKey(key);
    try {
      const response = await fetch("/api/admin/notifications", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: testKind === "confirmation" ? "test-confirmation" : "test-report", key, to: testRecipient.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "No se pudo solicitar el informe de prueba.");
      setTestNotice("Prueba solicitada. El correo se enviará en aproximadamente un minuto. Pulsa Actualizar para consultar el resultado.");
      await load();
    } catch (failure) { setError((failure as Error).message); }
    finally { setBusy(false); }
  }
  return (
    <section className="admin-panel notification-panel" aria-labelledby="notification-title">
      <div className="section-title">
        <div><Mail size={24} aria-hidden="true" /><h2 id="notification-title">Correos de tu agenda</h2></div>
        <button className="text-button" type="button" disabled={busy} onClick={() => void load()}><RefreshCw size={15} /> Actualizar</button>
      </div>
      <p>Confirmaciones para tus clientas y un resumen diario a las 20:00 de Colombia.</p>
      {error && <p className="error-message" role="alert">{error}</p>}
      {!status && !error && <p className="muted" role="status">Consultando el estado de los correos…</p>}
      {status && <>
        <p className={"tag " + (status.enabled && status.authorized && !status.demo ? "success" : "neutral")}>
          {status.demo ? "Demostración · sin envíos" : !status.enabled ? "Envíos desactivados" : status.authorized ? "Gmail autorizado" : "Falta autorizar Gmail"}
        </p>
        {!status.demo && status.enabled && !status.authorized && <p>Vuelve a conectar Google y concede el permiso para enviar correos.</p>}
        {!status.demo && status.enabled && !status.backgroundEnabled && <p className="notice">Los envíos programados están pausados. Activa los trabajos de fondo del servidor para recibir el resumen diario y recuperar correos pendientes.</p>}
        {!status.demo && status.enabled && status.backgroundEnabled && <p className="muted">Envíos automáticos activos.</p>}
        {!status.demo && status.enabled && !status.authorized && <a className="button secondary" href="/api/auth/google">Conectar Gmail</a>}
        <p className="muted" aria-live="polite">{status.pending} pendientes · {status.sent} enviados · {status.failed + status.uncertain} por revisar</p>
        {status.lastDigestAt && <p className="muted">Último resumen: {localDate(status.lastDigestAt)} · {localTime(status.lastDigestAt)}</p>}
        {status.issues.length > 0 && <ul className="notification-issues">
          {status.issues.map(job => <li key={job.id}>
            <div><strong>{job.kind === "digest" ? "Resumen · " + localDate(job.reference) : job.kind === "test-report" ? (job.template === "confirmation" ? "Confirmación de prueba" : "Informe de prueba") : "Confirmación · " + (appointments.find(item => item.id === job.reference)?.name || "Cita")}</strong><small>{localDate(job.createdAt)} · {localTime(job.createdAt)}</small><p>{job.status === "uncertain" ? "El envío no pudo comprobarse. Revisa Enviados en Gmail antes de repetirlo." : job.errorCode === "GMAIL_ACCESS" ? "Gmail rechazó el acceso. Revisa la conexión antes de reintentar." : "No se pudo enviar el correo. Revisa la conexión y vuelve a intentarlo."}</p></div>
            <button type="button" className="button secondary" disabled={busy || !status.enabled || !status.authorized}
              onClick={() => { if (job.status === "uncertain") { setAcknowledged(false); setReview(job); } else void retry(job); }}>Reintentar</button>
          </li>)}
        </ul>}
        {!status.issues.length && status.enabled && status.authorized && <p className="muted">No hay correos que requieran revisión.</p>}
        {!status.demo && status.enabled && status.authorized && <form className="notification-test" onSubmit={sendTest}>
          <label className="field">Tipo de correo de prueba
            <select value={testKind} disabled={busy} onChange={event => { setTestKind(event.target.value as "report" | "confirmation"); setTestKey(null); setTestNotice(""); }}>
              <option value="report">Informe diario</option><option value="confirmation">Confirmación de cita</option>
            </select>
          </label>
          <label className="field">Enviar correo de prueba a
            <input type="email" required maxLength={254} autoComplete="off" value={testRecipient} disabled={busy}
              onChange={event => { setTestRecipient(event.target.value); setTestKey(null); setTestNotice(""); }} />
          </label>
          <p>{testKind === "confirmation" ? "Usa datos ficticios y no crea ninguna cita." : "Incluye los datos actuales del informe. El resumen diario mantiene su destinatario habitual."}</p>
          <button type="submit" className="button secondary" disabled={busy || !status.backgroundEnabled}>{testKind === "confirmation" ? "Enviar confirmación de prueba" : "Enviar informe de prueba"}</button>
          {testNotice && <p role="status">{testNotice}</p>}
          {status.lastTestReport && <p role="status">{status.lastTestReport.template === "confirmation" ? "Última prueba de confirmación: " : "Última prueba: "}{status.lastTestReport.status === "sent" ? "Enviada" : status.lastTestReport.status === "pending" || status.lastTestReport.status === "sending" ? "Pendiente de envío" : "Requiere revisión"}{status.lastTestReport.sentAt ? " · " + localDate(status.lastTestReport.sentAt) + " · " + localTime(status.lastTestReport.sentAt) : ""}.</p>}
        </form>}
      </>}
      {review && <Dialog title="Revisar antes de reenviar" onClose={() => { if (!busy) setReview(null); }} preventClose={busy}>
        <p>Gmail podría haber enviado este correo aunque no recibimos la confirmación. Comprueba la carpeta Enviados antes de continuar.</p>
        <label className="checkbox-line"><input type="checkbox" checked={acknowledged} onChange={event => setAcknowledged(event.target.checked)} disabled={busy} /> He revisado Enviados y acepto que reintentar podría enviar un duplicado.</label>
        <div className="modal-actions"><button type="button" className="button secondary" disabled={busy} onClick={() => setReview(null)}>Volver</button><button type="button" className="button" disabled={busy || !acknowledged} onClick={() => void retry(review, true)}>{busy ? "Reintentando…" : "Reintentar correo"}</button></div>
      </Dialog>}
    </section>
  );
}
