"use client";
import { useId, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Check } from "lucide-react";
import type { Service, ServiceCategory } from "@/lib/model";
import { duration, money, priceRange } from "@/lib/format";
import { catalogCategories, categoryPresentation, allowsMultiple, serviceUnit, validServiceQuantity } from "@/lib/catalog-rules";
import { withServiceQuantity, quantityName } from "@/lib/service-quantity";
import { Dialog } from "./dialog";
import { ServiceQuantityInput } from "./service-quantity-input";

export function ServicePicker({ services, categories, value, onChange, quantities, onQuantityChange }: {
  services: Service[]; categories?: ServiceCategory[]; value: string[]; onChange: (value: string[]) => void;
  quantities: Record<string, number>; onQuantityChange: (id: string, value: number) => void;
}) {
  const [open, setOpen] = useState<string | null>(null), id = useId();
  const source = { services, categories }, allCategories = catalogCategories(source);
  const options = services.filter(s => s.category === open && s.active);
  const selected = options.filter(s => value.includes(s.id));
  const category = allCategories.find(c => c.name === open);
  const selectedValid = selected.every(s => validServiceQuantity(s, quantities[s.id] ?? 1));
  function toggle(service: Service) {
    if (value.includes(service.id)) { onChange(value.filter(id => id !== service.id)); return; }
    const same = services.filter(s => s.category === service.category).map(s => s.id);
    onChange([...(allowsMultiple(source, service.category) ? value : value.filter(id => !same.includes(id))), service.id]);
  }
  function estimate(service: Service) {
    const quantity = quantities[service.id] ?? 1;
    return withServiceQuantity(service, validServiceQuantity(service, quantity) ? quantity : 1);
  }
  return <>
    <div className="service-grid">
      {allCategories.map((category, index) => {
        const available = services.filter(s => s.category === category.name && s.active);
        if (!available.length) return null;
        const chosen = available.filter(s => value.includes(s.id)), presentation = categoryPresentation(category), captionId = id + "-service-" + index;
        return <button type="button" className={"service-card" + (chosen.length ? " is-selected" : "")} key={category.id} aria-label={category.name} aria-describedby={captionId} aria-haspopup="dialog" onClick={() => {
          setOpen(category.name);
          if (category.name === "Remiendos" && available.length === 1 && !chosen.length) onChange([...value, available[0].id]);
        }}>
          <span className="service-card-photo"><Image src={presentation.image} alt={presentation.alt} fill sizes="(max-width: 600px) 45vw, (max-width: 1000px) 30vw, 240px" loading={index < 3 ? "eager" : "lazy"} />
            {!!chosen.length && <span className="service-card-check"><Check size={14} aria-hidden="true" /><span className="sr-only">Seleccionado</span></span>}
          </span>
          <span className="service-card-body"><strong>{category.name}</strong><span className="service-card-caption" id={captionId}>{chosen.length ? chosen.map(s => quantityName(s, quantities[s.id] ?? 1)).join(" · ") : "Desde " + money(Math.min(...available.map(s => s.baseCOP)))}</span><ArrowUpRight size={16} className="service-card-arrow" aria-hidden="true" /></span>
        </button>;
      })}
    </div>
    {category && <Dialog title={category.name} onClose={() => setOpen(null)}><div className="service-dialog">
      <p className="service-dialog-description">{categoryPresentation(category).description}</p>
      <fieldset className="service-options"><legend>{category.selection === "multiple" ? "Selecciona una o varias opciones" : "Selecciona una opción"}</legend>
        {options.map(service => {
          const checked = value.includes(service.id), unit = serviceUnit(service), item = estimate(service);
          return <div key={service.id}>
            {!(category.name === "Remiendos" && options.length === 1) && <label className={"service-option" + (checked ? " checked" : "")}>
              <input type={category.selection === "multiple" ? "checkbox" : "radio"} name={id + "-category-" + category.id} checked={checked} onChange={() => toggle(service)} />
              <span className="selection-control" aria-hidden="true">{checked && <Check size={12} />}</span>
              <span className="option-description"><strong>{service.name}</strong><small>{duration(service.durationMin)}{unit ? " por " + unit.singular : ""}</small></span>
              <span className="option-price">{priceRange(service.baseCOP)}{unit ? " / " + unit.singular : ""}</span>
            </label>}
            {checked && unit && <><ServiceQuantityInput unit={unit} value={quantities[service.id] ?? 1} onChange={quantity => onQuantityChange(service.id, quantity)} /><p className="repair-estimate">Total estimado: <strong>{priceRange(item.baseCOP)}</strong> · {duration(item.durationMin)}</p></>}
          </div>;
        })}
      </fieldset>
      <p className="price-note">Precios orientativos · El valor final puede incluir extras.</p>
      <div className="modal-actions">
        {!!selected.length && <button type="button" className="text-button clear-service" onClick={() => onChange(value.filter(id => !options.some(s => s.id === id)))}>Quitar selección</button>}
        <button type="button" className="button" disabled={!selectedValid} onClick={event => event.currentTarget.closest("dialog")?.close()}>Listo <Check size={16} /></button>
      </div>
    </div></Dialog>}
  </>;
}
