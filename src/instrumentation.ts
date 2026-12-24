import { notificationBackgroundMode } from "./lib/notification-status";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const mode = notificationBackgroundMode(process.env);
    if (mode === "shared") {
      const { startBackground } = await import("./server/background");
      startBackground();
    } else if (mode === "mail") {
      const { startNotificationBackground } = await import("./server/notification-background");
      startNotificationBackground();
    }
  }
}
