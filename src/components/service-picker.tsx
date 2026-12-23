"use client";
import { useId, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Check } from "lucide-react";
import { CATEGORIES, type Category, type Service } from "@/lib/model";
import { duration, money, priceRange } from "@/lib/format";
import { servicePresentation } from "@/lib/service-presentation";
import { Dialog } from "./dialog";
import { NailQuantity } from "./nail-quantity";
import { isNailQuantity, withServiceQuantity, quantityName } from "@/lib/service-quantity";

export function ServicePicker({
  services,
  value,
  onChange,
  quantity,
  onQuantityChange,
}: {
  services: Service[];
  value: string[];
  onChange: (value: string[]) => void;
  quantity: number;
  onQuantityChange: (value: number) => void;
}) {
  const [open, setOpen] = useState<Category | null>(null);
  const id = useId();
  const options = services.filter((s) => s.category === open && s.active);
  const selected = options.filter((s) => value.includes(s.id));

  function toggle(service: Service) {
    if (value.includes(service.id)) {
      onChange(value.filter((id) => id !== service.id));
      return;
    }
    const same = services
      .filter((s) => s.category === service.category)
      .map((s) => s.id);
    onChange([
      ...(service.category === "Depilación"
        ? value
        : value.filter((id) => !same.includes(id))),
      service.id,
    ]);
  }

  return (
    <>
      <div className="service-grid">
        {CATEGORIES.map((category, index) => {
          const available = services.filter(
            (s) => s.category === category && s.active,
          );
          if (!available.length) return null;
          const chosen = available.filter((s) => value.includes(s.id));
          const presentation = servicePresentation[category];
          const captionId = id + "-service-" + index;
          return (
            <button
              type="button"
              className={"service-card" + (chosen.length ? " is-selected" : "")}
              key={category}
              aria-label={category}
              aria-describedby={captionId}
              aria-haspopup="dialog"
              onClick={() => {
                setOpen(category);
                if (category === "Remiendos" && !chosen.length) onChange([...value, available[0].id]);
              }}
            >
              <span className="service-card-photo">
                <Image
                  src={presentation.image}
                  alt={presentation.alt}
                  fill
                  sizes="(max-width: 600px) 45vw, (max-width: 1000px) 30vw, 240px"
                  loading={index < 3 ? "eager" : "lazy"}
                />
                {chosen.length > 0 && (
                  <span className="service-card-check">
                    <Check size={14} aria-hidden="true" />
                    <span className="sr-only">Seleccionado</span>
                  </span>
                )}
              </span>
              <span className="service-card-body">
                <strong>{category}</strong>
                <span className="service-card-caption" id={captionId}>
                  {chosen.length
                    ? category === "Remiendos" ? quantityName(chosen[0],quantity) : chosen.map((s) => s.name).join(" · ")
                    : "Desde " + money(Math.min(...available.map((s) => s.baseCOP)))}
                </span>
                <ArrowUpRight size={16} className="service-card-arrow" aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </div>
      {open && (
        <Dialog title={open} onClose={() => setOpen(null)}>
          <div className="service-dialog">
            <p className="service-dialog-description">
              {servicePresentation[open].description}
            </p>
            {open === "Remiendos" ? <>
              <NailQuantity value={quantity} onChange={onQuantityChange} />
              <p className="repair-estimate">Total estimado: <strong>{priceRange(withServiceQuantity(options[0], isNailQuantity(quantity) ? quantity : 1).baseCOP)}</strong> · {duration(options[0].durationMin * (isNailQuantity(quantity) ? quantity : 1))}</p>
            </> : <fieldset className="service-options">
              <legend>{open === "Depilación" ? "Selecciona tus zonas" : "Selecciona una opción"}</legend>
              {options.map((service) => {
                const checked = value.includes(service.id);
                return (
                  <label
                    className={"service-option" + (checked ? " checked" : "")}
                    key={service.id}
                  >
                    <input
                      type={open === "Depilación" ? "checkbox" : "radio"}
                      name={id + "-category-" + open}
                      checked={checked}
                      onChange={() => toggle(service)}
                    />
                    <span className="selection-control" aria-hidden="true">
                      {checked && <Check size={12} />}
                    </span>
                    <span className="option-description">
                      <strong>{service.name}</strong>
                      <small>{duration(service.durationMin)}</small>
                    </span>
                    <span className="option-price">{priceRange(service.baseCOP)}</span>
                  </label>
                );
              })}
            </fieldset>}
            <p className="price-note">Precios orientativos · El valor final puede incluir extras.</p>
            <div className="modal-actions">
              {selected.length > 0 && (
                <button
                  type="button"
                  className="text-button clear-service"
                  onClick={() =>
                    onChange(value.filter((id) => !options.some((s) => s.id === id)))
                  }
                >
                  Quitar selección
                </button>
              )}
              <button
                type="button"
                className="button"
                disabled={open === "Remiendos" && !isNailQuantity(quantity)}
                onClick={(event) => event.currentTarget.closest("dialog")?.close()}
              >
                Listo <Check size={16} />
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
