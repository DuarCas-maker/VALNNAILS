import { runNotifications } from "./notifications";

const shared = globalThis as typeof globalThis & {
  agendaEmailBackground?: ReturnType<typeof setInterval>;
};
export function startNotificationBackground() {
  if (shared.agendaEmailBackground) return;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try { await runNotifications(); }
    catch { /* Queue status remains visible in Connections; no personal data in logs. */ }
    finally { running = false; }
  };
  shared.agendaEmailBackground = setInterval(() => { void tick(); }, 60_000);
  shared.agendaEmailBackground.unref();
  void tick();
}
