import { CATEGORIES, type DataState, type Service } from "./model";
import { catalogCategories } from "./catalog-rules";
const definitions: [number, string, string, number, number][] = [
  [0, "polygel-bano", "Baño", 100000, 150],
  [0, "polygel-mantenimiento-bano", "Mantenimiento de baño", 80000, 150],
  [0, "polygel-montura", "Montura", 120000, 150],
  [0, "polygel-mantenimiento-montura", "Mantenimiento montura", 100000, 150],
  [1, "soft-mantenimiento", "Mantenimiento", 80000, 150],
  [1, "soft-montura", "Montura", 100000, 150],
  [2, "semi-manos", "Manos", 50000, 90],
  [2, "semi-pies", "Pies", 50000, 90],
  [2, "semi-ambos", "Manos y pies", 100000, 180],
  [3, "rubber", "Base rubber", 90000, 90],
  [4, "tradicional-manos", "Manos", 25000, 60],
  [4, "tradicional-pies", "Pies", 40000, 60],
  [4, "tradicional-ambos", "Manos y pies", 65000, 120],
  [5, "pestanas", "Ondulado de pestañas", 50000, 60],
  [6, "depilacion-cejas", "Cejas", 12000, 10],
  [6, "depilacion-bigote", "Bigote", 8000, 5],
  [6, "depilacion-piernas", "Piernas", 50000, 30],
  [6, "depilacion-axilas", "Axilas", 20000, 15],
  [6, "depilacion-bikini", "Bikini", 70000, 60],
  [7, "remiendos", "Por uña", 10000, 10],
];
export function initialCatalog(): Service[] {
  return definitions.map(([category, id, name, baseCOP, durationMin]) => ({
    id,
    category: CATEGORIES[category],
    name,
    baseCOP,
    durationMin,
    active: true,
  }));
}
export function initialState(demo = false): DataState {
  return {
    schemaVersion: 1,
    revision: 0,
    settings: {
      name: "VALNNAILS",
      capacity: demo ? 2 : 0,
      enabled: demo,
      leadHours: 24,
      horizonDays: 7,
      stepMin: 30,
      bufferMin: 15,
      weekly: Array.from({ length: 7 }, (_, i) => ({
        day: i + 1,
        intervals: demo && i < 6 ? [{ start: "09:00", end: "18:00" }] : [],
      })),
      blocks: [],
    },
    services: initialCatalog(),
    categories: catalogCategories({ services: [] }),
    employees: demo
      ? [
          { id: "profesional-demo-1", name: "Profesional 1", active: true },
          { id: "profesional-demo-2", name: "Profesional 2", active: true },
        ]
      : [],
    appointments: [],
    payments: [],
    records: [],
    audit: [],
    busy: [],
    lastSyncAt: null,
    syncError: null,
  };
}
