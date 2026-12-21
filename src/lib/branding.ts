export const BUSINESS_NAME = "VALNNAILS";

// Present the former seed label without rewriting existing business records.
export function businessName(name?: string) {
  return !name || name === "Agenda de servicios" ? BUSINESS_NAME : name;
}
