import { AppError, type Service, type UnitSettings } from "./model";
import { serviceUnit, validServiceQuantity } from "./catalog-rules";

export const MAX_NAILS = 20;
export const isNailQuantity = (value: number) => Number.isInteger(value) && value >= 1 && value <= MAX_NAILS;
export function quantityName(service: Pick<Service, "category" | "name"> & { unit?: UnitSettings }, quantity = 1) {
  const unit = serviceUnit(service);
  if (!unit) return service.name;
  const label = `${quantity} ${quantity === 1 ? unit.singular : unit.plural}`;
  return service.category === "Remiendos" ? label : (unit.name || service.name) + " · " + label;
}
export function withServiceQuantity<T extends Pick<Service, "category" | "name" | "baseCOP" | "durationMin"> & { quantity?: number; unit?: UnitSettings }>(service: T, quantity = service.quantity ?? 1): T & { quantity?: number; unit?: UnitSettings } {
  const unit = serviceUnit(service);
  if (!validServiceQuantity(service, quantity))
    throw new AppError("QUANTITY", unit ? `Selecciona una cantidad entera de 1 a ${unit.max} ${unit.plural}.` : "Este servicio no admite cantidades.");
  if (!unit) return service;
  const previous = service.quantity ?? 1;
  const baseCOP = service.baseCOP / previous * quantity;
  const durationMin = service.durationMin / previous * quantity;
  if (!Number.isSafeInteger(baseCOP) || baseCOP < 0 || baseCOP > 1_000_000_000 || !Number.isSafeInteger(durationMin) || durationMin < 5 || durationMin > 600)
    throw new AppError("QUANTITY", "La cantidad supera el precio o tiempo permitido para este servicio.");
  const snapshotUnit = { ...unit, name: unit.name || service.name };
  return { ...service, unit: snapshotUnit, name: quantityName({ ...service, unit: snapshotUnit }, quantity), quantity, baseCOP, durationMin };
}
