import { initialCatalog } from "./catalog";
import type { DataState } from "./model";
export const CATALOG_UPGRADE_ID = "polygel-remiendos-v1";
export function upgradedCatalog(state: DataState) {
  if (state.audit.some(a => a.entityId === CATALOG_UPGRADE_ID)) return null;
  const definitions = initialCatalog().filter(s => s.category === "Polygel" || s.category === "Remiendos");
  if (definitions.every(s => state.services.some(old => old.id === s.id))) return null;
  const services = state.services.map(s => definitions.find(d => d.id === s.id) || s);
  for (const definition of definitions)
    if (!services.some(s => s.id === definition.id)) services.push(definition);
  return services;
}
