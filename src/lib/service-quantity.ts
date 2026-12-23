import { AppError, type Service } from "./model";

export const MAX_NAILS = 20;
export const isNailQuantity = (value: number) => Number.isInteger(value) && value >= 1 && value <= MAX_NAILS;
export function quantityName(service: Pick<Service, "category" | "name">, quantity = 1) {
  return service.category === "Remiendos" ? `${quantity} ${quantity === 1 ? "uña" : "uñas"}` : service.name;
}
export function withServiceQuantity<T extends Pick<Service, "category" | "name" | "baseCOP" | "durationMin"> & { quantity?: number }>(service: T, quantity = service.quantity ?? 1): T & { quantity?: number } {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_NAILS || (service.category !== "Remiendos" && quantity !== 1))
    throw new AppError("QUANTITY", "Selecciona entre 1 y 20 uñas. La cantidad solo se aplica a Remiendos.");
  if (service.category !== "Remiendos") return service;
  const previous = service.quantity ?? 1;
  const baseCOP = service.baseCOP / previous * quantity;
  const durationMin = service.durationMin / previous * quantity;
  if (!Number.isSafeInteger(baseCOP) || baseCOP < 0 || baseCOP > 1_000_000_000 || !Number.isSafeInteger(durationMin) || durationMin < 5 || durationMin > 600)
    throw new AppError("QUANTITY", "La cantidad supera el precio o tiempo permitido para este servicio.");
  return { ...service, name: quantityName(service, quantity), quantity, baseCOP, durationMin };
}
