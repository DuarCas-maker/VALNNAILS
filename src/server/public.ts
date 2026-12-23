import type { PublicInfo } from "@/lib/model";
import { businessName } from "@/lib/branding";
import { engine } from "./engine";
import { runtime } from "./config";
import { catalogCategories } from "@/lib/catalog-rules";
export async function publicInfo(): Promise<PublicInfo> {
  const { state, connected } = await (await engine()).view(),
    s = state.settings;
  return {
    name: businessName(s.name),
    services: state.services.filter((s) => s.active),
    categories: catalogCategories(state).filter(c => state.services.some(s => s.active && s.category === c.name)),
    leadHours: s.leadHours,
    horizonDays: s.horizonDays,
    stepMin: s.stepMin,
    bufferMin: s.bufferMin,
    available: connected && s.enabled && s.capacity > 0,
    demo: runtime().demo,
  };
}
