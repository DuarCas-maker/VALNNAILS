"use client";
import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Check, Plus } from "lucide-react";
import type { DataState } from "@/lib/model";
import { catalogCategories, categoryPresentation, normalizedCatalogName } from "@/lib/catalog-rules";
import { catalogCreateSchema, type AdminCommand } from "@/lib/validation";
import { duration, priceRange } from "@/lib/format";
import { Dialog } from "./dialog";
import type { SaveCommand } from "./admin-types";
import styles from "./catalog-wizard.module.css";

export type CatalogCreation = Extract<AdminCommand, { type: "catalog-create" }>;
export type SaveCatalog = (command: CatalogCreation, photo: File | null) => Promise<boolean>;
export function CatalogWizard({ state, busy, onClose, onSave }: { state: DataState; busy: boolean; onClose: () => void; onSave: SaveCatalog }) {
  const categories = catalogCategories(state);
  const [key] = useState(() => crypto.randomUUID()), [step, setStep] = useState(1);
  const [newCategory, setNewCategory] = useState(false), [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [categoryName, setCategoryName] = useState(""), [description, setDescription] = useState(""), [selection, setSelection] = useState<"single" | "multiple">("single");
  const [photo, setPhoto] = useState<File | null>(null), [preview, setPreview] = useState("");
  const [name, setName] = useState(""), [price, setPrice] = useState(""), [minutes, setMinutes] = useState("60"), [active, setActive] = useState(true);
  const [perUnit, setPerUnit] = useState(false), [singular, setSingular] = useState("unidad"), [plural, setPlural] = useState("unidades"), [maximum, setMaximum] = useState("20");
  const [issue, setIssue] = useState<{ field: string; message: string } | null>(null);
  const form = useRef<HTMLFormElement>(null), saving = useRef(false), previewUrl = useRef(""), issueId = useId();
  const existingCategory = categories.find(c => c.id === categoryId);
  const repairs = !newCategory && existingCategory?.name === "Remiendos";
  const unitEnabled = perUnit || repairs;
  const category = newCategory ? { name: categoryName.trim(), selection, description: description.trim() } : { id: categoryId };
  const service = { name: name.trim(), baseCOP: price === "" ? NaN : Number(price), durationMin: Number(minutes), active,
    ...(unitEnabled ? { unit: repairs ? { singular: "uña", plural: "uñas", max: 20 } : { singular: singular.trim(), plural: plural.trim(), max: Number(maximum) } } : {}) };
  const displayName = newCategory ? categoryName || "Nueva categoría" : existingCategory?.name || "Categoría";
  const image = (newCategory ? preview : "") || (!newCategory && existingCategory ? categoryPresentation(existingCategory).image : "/images/services/generic.svg");
  function choosePhoto(file: File | null) {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = file ? URL.createObjectURL(file) : "";
    setPhoto(file); setPreview(previewUrl.current);
  }
  useEffect(() => () => { if (previewUrl.current) URL.revokeObjectURL(previewUrl.current); }, []);
  useEffect(() => { form.current?.querySelector<HTMLElement>('fieldset:not([hidden]) input, fieldset:not([hidden]) select, [data-review]')?.focus(); }, [step]);
  useEffect(() => { if (issue) (form.current?.elements.namedItem(issue.field) as HTMLElement | null)?.focus(); }, [issue]);
  function props(field: string) { return { "aria-invalid": issue?.field === field || undefined, "aria-describedby": issue?.field === field ? issueId : undefined }; }
  function validate(block: number) {
    if (block === 1) {
      const result = catalogCreateSchema.shape.category.safeParse(category);
      if (!result.success || (!newCategory && !existingCategory)) { setIssue({ field: newCategory ? (description.includes("\u0000") ? "category.description" : "category.name") : "category.id", message: "Revisa el nombre y la descripción de la categoría." }); return false; }
      if (newCategory && categories.some(c => normalizedCatalogName(c.name) === normalizedCatalogName(categoryName))) { setIssue({ field: "category.name", message: "Esta categoría ya existe. Elígela para añadir una opción." }); return false; }
    } else {
      const result = catalogCreateSchema.shape.service.safeParse(service);
      if (!result.success) {
        const error = result.error.issues[0], field = error.path.length ? error.path.join(".") : "unit.max";
        const messages: Record<string, string> = { name: "Escribe un nombre de 2 a 80 caracteres.", baseCOP: "Escribe un precio base entero entre $0 y $1.000.000.000.", durationMin: "La duración debe ser un número entero entre 5 y 600 minutos.", "unit.singular": "Escribe el nombre de la unidad en singular.", "unit.plural": "Escribe el nombre de la unidad en plural.", "unit.max": "Revisa el máximo: el precio y el tiempo de todas sus unidades deben caber en el límite de este servicio (hasta 10 horas)." };
        setIssue({ field, message: messages[field] || error.message }); return false;
      }
      if (state.services.some(s => s.category === displayName && normalizedCatalogName(s.name) === normalizedCatalogName(name))) { setIssue({ field: "name", message: "Ya existe una opción con ese nombre en esta categoría." }); return false; }
    }
    setIssue(null); return true;
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); if (busy || saving.current) return;
    if (step < 3) { if (validate(step)) setStep(step + 1); return; }
    const parsed = catalogCreateSchema.safeParse({ type: "catalog-create", key, category, service });
    if (!parsed.success) { setStep(2); validate(2); return; }
    saving.current = true;
    try { if (await onSave(parsed.data, newCategory ? photo : null)) onClose(); }
    finally { saving.current = false; }
  }
  return <Dialog title="Registrar nuevo servicio" onClose={onClose} preventClose={busy} wide>
    <form ref={form} onSubmit={submit} noValidate className={styles.wizard} aria-busy={busy}>
      <ol className={styles.steps} aria-label="Pasos del catálogo">{["Categoría", "Servicio y precio", "Revisar"].map((label, index) => <li key={label} aria-current={step === index + 1 ? "step" : undefined}><span>{step > index + 1 ? <Check size={14} /> : index + 1}</span>{label}</li>)}</ol>
      {issue && <p className="error-message" role="alert" id={issueId}>{issue.message}</p>}
      <div className={styles.layout}>
        <aside className={styles.preview} aria-label="Vista previa del servicio"><Image src={image} alt={displayName} width={480} height={320} unoptimized={!!preview} /><div><span className="eyebrow">TU CATÁLOGO</span><h3>{displayName}</h3><strong>{name || "Nombre del servicio"}</strong><p>{Number.isFinite(service.baseCOP) ? priceRange(service.baseCOP) : "Define el precio base"}{unitEnabled ? " por " + (service.unit?.singular || "unidad") : ""}</p><p>{Number.isFinite(service.durationMin) ? duration(service.durationMin) : "Define la duración"}{unitEnabled ? " por " + service.unit?.singular : ""}</p>{unitEnabled && <small>De 1 a {service.unit?.max || "…"} {service.unit?.plural}</small>}</div></aside>
        <div className={styles.content}>
          <fieldset disabled={busy} hidden={step !== 1}><legend>¿Dónde aparecerá?</legend>
            <label className="field">Categoría<select value={newCategory ? "new" : categoryId} name="category.id" {...props("category.id")} onChange={e => { setIssue(null); setNewCategory(e.target.value === "new"); if (e.target.value !== "new") setCategoryId(e.target.value); }}>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="new">+ Crear una categoría nueva</option>
            </select></label>
            {newCategory && <>
              <label className="field">Nombre de la categoría<input name="category.name" maxLength={80} value={categoryName} {...props("category.name")} onChange={e => setCategoryName(e.target.value)} placeholder="Ej. Masajes" /></label>
              <label className="field">Descripción (opcional)<textarea name="category.description" {...props("category.description")} maxLength={500} value={description} onChange={e => setDescription(e.target.value)} rows={3} /></label>
              <label className="field">Opciones que puede elegir la clienta<select value={selection} onChange={e => setSelection(e.target.value as "single" | "multiple")}><option value="single">Una sola opción</option><option value="multiple">Varias opciones acumulables</option></select></label>
              <label className="field">Foto de la categoría (opcional)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" {...props("photo")} onChange={e => { const file = e.target.files?.[0] || null; if (file && (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)) { e.target.value = ""; choosePhoto(null); setIssue({ field: "photo", message: "Elige una foto JPG, PNG o WebP de hasta 5 MB." }); } else { choosePhoto(file); setIssue(null); } }} /><small>JPG, PNG o WebP, hasta 5 MB. Si la omites usaremos una imagen genérica.</small></label>
              {photo && <button type="button" className="text-button" onClick={() => { choosePhoto(null); const input = form.current?.elements.namedItem("photo") as HTMLInputElement; if (input) input.value = ""; }}>Quitar foto</button>}
            </>}
          </fieldset>
          <fieldset disabled={busy} hidden={step !== 2}><legend>Servicio, precio y duración</legend>
            <label className="field">Nombre del servicio u opción<input name="name" maxLength={80} value={name} {...props("name")} onChange={e => setName(e.target.value)} placeholder="Ej. Masaje relajante" /></label>
            <label className="field">Forma de calcular<select value={unitEnabled ? "unit" : "fixed"} disabled={repairs} onChange={e => setPerUnit(e.target.value === "unit")}><option value="fixed">Precio y duración fijos</option><option value="unit">Precio y duración por unidad</option></select></label>
            <div className={styles.two}>
              <label className="field">Precio base{unitEnabled ? " por unidad" : ""} (COP)<input type="number" inputMode="numeric" name="baseCOP" min={0} max={1000000000} step={1} value={price} {...props("baseCOP")} onChange={e => setPrice(e.target.value)} /></label>
              <label className="field">Duración{unitEnabled ? " por unidad" : ""} (minutos)<input type="number" inputMode="numeric" name="durationMin" min={5} max={600} step={1} value={minutes} {...props("durationMin")} onChange={e => setMinutes(e.target.value)} /></label>
            </div>
            {unitEnabled && <><div className={styles.two}>
              <label className="field">Unidad en singular<input name="unit.singular" maxLength={30} disabled={repairs} value={repairs ? "uña" : singular} {...props("unit.singular")} onChange={e => setSingular(e.target.value)} placeholder="Ej. sesión" /></label>
              <label className="field">Unidad en plural<input name="unit.plural" maxLength={30} disabled={repairs} value={repairs ? "uñas" : plural} {...props("unit.plural")} onChange={e => setPlural(e.target.value)} placeholder="Ej. sesiones" /></label>
            </div><label className="field">Cantidad máxima<input type="number" inputMode="numeric" name="unit.max" min={1} max={1000} step={1} disabled={repairs} value={repairs ? "20" : maximum} {...props("unit.max")} onChange={e => setMaximum(e.target.value)} /><small>La clienta podrá elegir desde 1 unidad. El tiempo máximo por servicio es de 10 horas.</small></label></>}
            <p className={styles.note}>A la clienta se mostrará el precio base y un rango de hasta el 30 % adicional. El valor final puede incluir extras.</p>
            <label className="checkbox-label"><input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} /> Disponible para reservar</label>
          </fieldset>
          {step === 3 && <div className={styles.review} data-review tabIndex={-1}><h3>Revisa antes de guardar</h3><dl><div><dt>Categoría</dt><dd>{displayName}{newCategory ? " (nueva)" : ""}</dd></div><div><dt>Servicio</dt><dd>{name}</dd></div><div><dt>Precio orientativo</dt><dd>{priceRange(service.baseCOP)}{unitEnabled ? " / " + service.unit?.singular : ""}</dd></div><div><dt>Duración</dt><dd>{duration(service.durationMin)}{unitEnabled ? " / " + service.unit?.singular : ""}</dd></div>{unitEnabled && <div><dt>Cantidades</dt><dd>De 1 a {service.unit?.max} {service.unit?.plural}</dd></div>}<div><dt>Estado</dt><dd>{active ? "Disponible para reservar" : "Inactivo"}</dd></div></dl><p>Las reservas y los registros anteriores conservan sus valores.</p></div>}
        </div>
      </div>
      <div className={styles.actions}><button type="button" className="button secondary" disabled={busy} onClick={() => { if (step > 1) { setIssue(null); setStep(step - 1); } else onClose(); }}><ArrowLeft size={16} />{step > 1 ? "Anterior" : "Cancelar"}</button><button type="submit" className="button" disabled={busy}>{busy ? "Guardando…" : step < 3 ? "Continuar" : "Crear servicio"}{step < 3 ? <ArrowRight size={16} /> : <Check size={16} />}</button></div>
    </form>
  </Dialog>;
}

export function EmployeeCreateDialog({ busy, onClose, onSave }: { busy: boolean; onClose: () => void; onSave: SaveCommand }) {
  const [name, setName] = useState(""), saving = useRef(false);
  return <Dialog title="Añadir empleado" onClose={onClose} preventClose={busy}><form className={styles.employee} onSubmit={async e => { e.preventDefault(); if (busy || saving.current) return; saving.current = true; try { if (await onSave({ type: "employee", name, active: true })) onClose(); } finally { saving.current = false; } }}>
    <label className="field">Nombre del empleado<input name="employeeName" autoFocus required minLength={2} maxLength={80} disabled={busy} value={name} onChange={e => setName(e.target.value)} placeholder="Escribe su nombre" /></label>
    <div className={styles.actions}><button type="button" className="button secondary" disabled={busy} onClick={onClose}>Cancelar</button><button className="button" disabled={busy}><Plus size={16} />{busy ? "Guardando…" : "Añadir empleado"}</button></div>
  </form></Dialog>;
}
