import { CATEGORIES, type Service, type ServiceCategory, type UnitSettings } from "./model";
import { servicePresentation } from "./service-presentation";

export const MAX_SELECTED_SERVICES = 100;
export const MAX_UNITS = 1000;
export const normalizedCatalogName = (name: string) => name.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").replace(/\s+/g, " ");
export function catalogCategories(source: { services: readonly Pick<Service, "category">[]; categories?: readonly ServiceCategory[] }): ServiceCategory[] {
  const categories: ServiceCategory[] = CATEGORIES.map((name, i) => ({ id: "category-" + i, name, selection: name === "Depilación" ? "multiple" : "single" }));
  for (const category of source.categories || []) {
    const index = categories.findIndex(c => c.name === category.name);
    if (index < 0) categories.push(category); else categories[index] = category;
  }
  for (const service of source.services) if (!categories.some(c => c.name === service.category))
    categories.push({ id: service.category, name: service.category, selection: "single" });
  return categories;
}
export function allowsMultiple(source: Parameters<typeof catalogCategories>[0], name: string) {
  return catalogCategories(source).find(c => c.name === name)?.selection === "multiple";
}
export function categoryPresentation(category: ServiceCategory) {
  const original = Object.hasOwn(servicePresentation, category.name) ? servicePresentation[category.name] : undefined;
  return {
    image: category.imageId ? "/api/catalog-images/" + encodeURIComponent(category.id) : original?.image || "/images/services/generic.svg",
    alt: category.imageId ? category.name : original?.alt || category.name,
    description: category.description || original?.description || "Elige los servicios que deseas reservar.",
  };
}
export function serviceUnit(service: { category: string; unit?: UnitSettings }) {
  return service.unit || (service.category === "Remiendos" ? { singular: "uña", plural: "uñas", max: 20 } : undefined);
}
export function validServiceQuantity(service: Parameters<typeof serviceUnit>[0], value: number) {
  return Number.isInteger(value) && value >= 1 && value <= (serviceUnit(service)?.max ?? 1);
}
