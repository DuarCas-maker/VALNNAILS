import { engine } from "./engine";
import { runNotifications } from "./notifications";
const shared = globalThis as typeof globalThis & {
  agendaBackground?: ReturnType<typeof setInterval>;
};
export function startBackground() {
  if (shared.agendaBackground) return;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await (await engine()).sync();
      await runNotifications();
    } catch {
      /* Visible integration status and durable journal are used instead of PII logs. */
    } finally {
      running = false;
    }
  };
  shared.agendaBackground = setInterval(() => {
    void tick();
  }, 60000);
  shared.agendaBackground.unref();
  void tick();
}
