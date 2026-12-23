"use client";
import { useId } from "react";
import type { UnitSettings } from "@/lib/model";

export function ServiceQuantityInput({ unit, value, onChange, name }: { unit: UnitSettings; value: number; onChange: (value: number) => void; name?: string }) {
  const id = useId(), valid = Number.isInteger(value) && value >= 1 && value <= unit.max;
  return <label className="field nail-quantity">Número de {unit.plural}
    <input type="number" inputMode="numeric" name={name} min={1} max={unit.max} step={1} required value={value || ""} onChange={e => onChange(Number(e.target.value))} aria-describedby={id} aria-invalid={!valid || undefined} />
    <small id={id}>{valid ? `De 1 a ${unit.max} ${unit.plural}.` : `Ingresa un número entero entre 1 y ${unit.max} ${unit.plural}.`}</small>
  </label>;
}
