"use client";
// Browser fixture: renders the production component with no network/persistence.
import { useState } from "react";
import { RecordDialog } from "../../src/components/admin-record";
import { NoticeContext } from "../../src/components/notice-context";
import { initialState } from "../../src/lib/catalog";
import type { Appointment, ServiceRecord } from "../../src/lib/model";
import type { AdminCommand } from "../../src/lib/validation";

export function RecordPreview({ scenario, outcome }: { scenario: string; outcome: string }) {
  const [open, setOpen] = useState(true), [busy, setBusy] = useState(false);
  const [calls, setCalls] = useState(0), [last, setLast] = useState<AdminCommand | null>(null);
  const [notice, setNotice] = useState<{ message: string; kind: "error" } | null>(null);
  const state = initialState(true);
  const stamp = "2026-12-21T09:00:00-05:00";
  const line = {
    id: "qa-line", serviceId: "semi-manos", category: "Semipermanente" as const,
    name: "Manos", baseCOP: 50000, durationMin: 90, employeeId: "profesional-demo-1",
  };
  const appointment: Appointment = {
    id: "qa-appointment", key: "qa-key", name: "Clienta ficticia", phone: "+570000000000",
    start: stamp, end: "2026-12-21T10:30:00-05:00", status: "confirmed", lines: [line],
    conflicts: [], googleEventId: "qa-event", createdAt: stamp, updatedAt: stamp,
  };
  const record: ServiceRecord = {
    id: "qa-record", appointmentId: appointment.id, name: appointment.name, phone: appointment.phone,
    date: "2026-12-21", lines: [{ ...line, baseCOP: 40000, extraCOP: 10000 }],
    collectedCOP: 5000, status: "active", createdAt: stamp, updatedAt: stamp,
  };
  state.payments = ["verified", "pending"].map((status, i) => ({
    id: "qa-payment-" + i, appointmentId: appointment.id, recordId: null,
    amountCOP: i === 0 ? 20000 : 10000, receiptId: null,
    status: status as "verified" | "pending", createdAt: stamp, updatedAt: stamp,
  }));
  return (
    <main>
      <p>Prueba aislada del registro · Sin API ni guardado de datos</p>
      <output data-testid="save-calls">{calls}</output>
      <pre data-testid="save-payload">{JSON.stringify(last)}</pre>
      {!open && <p>Registro simulado guardado o cerrado</p>}
      <NoticeContext.Provider value={notice}>
        {open && <RecordDialog
          state={state}
          appointment={scenario === "appointment" ? appointment : undefined}
          existing={scenario === "edit" ? record : undefined}
          busy={busy} onClose={() => setOpen(false)}
          onSave={async (command) => {
            setCalls((n) => n + 1); setLast(command); setBusy(true); setNotice(null);
            await new Promise((resolve) => setTimeout(resolve, 1200));
            setBusy(false);
            if (outcome === "error") {
              setNotice({ kind: "error", message: "No se pudo guardar. Prueba de recuperación." });
              return false;
            }
            return true;
          }}
        />}
      </NoticeContext.Provider>
    </main>
  );
}
