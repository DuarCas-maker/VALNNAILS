import { MAX_SELECTED_SERVICES } from "./catalog-rules";
import { recordSchema } from "./validation";

export type RecordBlock = 1 | 2 | 3;
export type RecordFormDraft = {
  name: string;
  phone: string;
  date: string;
  lines: {
    serviceId: string;
    employeeId: string | null;
    extraCOP: number;
    baseCOP?: number;
    quantity?: number;
  }[];
  collectedCOP: number;
  reason: string;
};
export type RecordFormIssue = {
  section: RecordBlock;
  field: string;
  message: string;
};

const sections = {
  1: recordSchema.pick({ name: true, phone: true, date: true }),
  2: recordSchema.pick({ lines: true }),
  3: recordSchema.pick({ collectedCOP: true, reason: true }),
};

export function validateRecordBlock(
  section: RecordBlock,
  draft: RecordFormDraft,
): RecordFormIssue | null {
  const input = section === 1
    ? { name: draft.name, phone: draft.phone, date: draft.date }
    : section === 2
      ? { lines: draft.lines }
      : { collectedCOP: draft.collectedCOP, reason: draft.reason };
  const result = sections[section].safeParse(input);
  if (result.success) return null;
  const path = result.error.issues[0].path;
  let field = String(path[0]);
  let message: string;
  if (field === "lines") {
    if (path.length < 3) {
      field = "servicePicker";
      message = draft.lines.length > MAX_SELECTED_SERVICES
        ? "Puedes registrar hasta 100 servicios."
        : "Añade al menos un servicio para continuar.";
    } else {
      field = "line-" + String(path[1]) + "-" + String(path[2]);
      message = path[2] === "extraCOP"
        ? "El extra debe ser un valor entero entre $0 y $1.000.000.000."
        : path[2] === "quantity" ? "Ingresa una cantidad entera válida para este servicio."
        : "Revisa el servicio y el empleado seleccionado.";
    }
  } else {
    const messages: Record<string, string> = {
      name: "Escribe un nombre de 2 a 100 caracteres.",
      phone: "Escribe un WhatsApp válido con indicativo de país.",
      date: "Selecciona una fecha válida.",
      collectedCOP: "El pago debe ser un valor entero entre $0 y $1.000.000.000.",
      reason: "Escribe una nota o motivo de 3 a 300 caracteres.",
    };
    message = messages[field] || "Revisa la información de este bloque.";
  }
  return { section, field, message };
}

export function firstRecordIssue(draft: RecordFormDraft) {
  for (const section of [1, 2, 3] as const) {
    const issue = validateRecordBlock(section, draft);
    if (issue) return issue;
  }
  return null;
}
