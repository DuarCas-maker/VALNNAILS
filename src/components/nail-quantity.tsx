"use client";
import { useId } from "react";
import { isNailQuantity, MAX_NAILS } from "@/lib/service-quantity";
export function NailQuantity({ value, onChange, name }: { value: number; onChange: (value: number) => void; name?: string }) {
  const id = useId();
  return <label className="field nail-quantity">
    Número de uñas
    <input type="number" inputMode="numeric" name={name} min={1} max={MAX_NAILS} step={1} required value={value || ""} onChange={e => onChange(Number(e.target.value))} aria-describedby={id} aria-invalid={!isNailQuantity(value) || undefined} />
    <small id={id}>{isNailQuantity(value) ? "De 1 a 20 uñas." : "Ingresa un número entero entre 1 y 20 uñas."}</small>
  </label>;
}
