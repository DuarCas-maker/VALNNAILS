import type { PublicInfo } from "@/lib/model";
import { businessName } from "@/lib/branding";
import { engine } from "./engine";
import { runtime } from "./config";
export async function publicInfo(): Promise<PublicInfo> {
  const { state, connected } = await (await engine()).view(),
    s = state.settings;
  return {
    name: businessName(s.name),
    services: state.services.filter((s) => s.active),
    leadHours: s.leadHours,
    horizonDays: s.horizonDays,
    stepMin: s.stepMin,
    bufferMin: s.bufferMin,
    available: connected && s.enabled && s.capacity > 0,
    demo: runtime().demo,
  };
}
