import { z } from "zod";
import { MAX_SELECTED_SERVICES, MAX_UNITS } from "./catalog-rules";
import { colombianPhone } from "./phone";
const quantity = z.number().int().min(1).max(MAX_UNITS);
export const quantitiesSchema = z.record(z.string().min(1).max(80), quantity)
  .refine(v => Object.keys(v).length <= MAX_SELECTED_SERVICES && (v.remiendos === undefined || v.remiendos <= 20));
const amount = z.number().int().min(0).max(1_000_000_000);
const catalogName = z.string().trim().min(2).max(80).regex(/^[^\u0000-\u001f\u007f]+$/);
const unitLabel = z.string().trim().min(1).max(30).regex(/^[^\u0000-\u001f\u007f]+$/);
export const unitSchema = z.object({ singular: unitLabel, plural: unitLabel, max: quantity }).strict();
const serviceFields = z.object({ name: catalogName, baseCOP: amount, durationMin: z.number().int().min(5).max(600), active: z.boolean(), unit: unitSchema.optional() }).strict();
const serviceFits = (v: { baseCOP: number; durationMin: number; category?: string; unit?: { max: number } }) => {
  const max = v.unit?.max ?? (v.category === "Remiendos" ? 20 : 1);
  return v.baseCOP * max <= 1_000_000_000 && v.durationMin * max <= 600;
};
const serviceFitsMessage = "El máximo de unidades debe caber en 600 minutos y en el límite de precio por servicio.";
export const catalogServiceSchema = serviceFields.extend({ id: z.string().min(1).max(80), category: catalogName }).refine(serviceFits, serviceFitsMessage);
export const catalogCreateSchema = z.object({
  type: z.literal("catalog-create"), key: z.uuid(),
  category: z.union([
    z.object({ id: z.string().min(1).max(80) }).strict(),
    z.object({ name: catalogName, selection: z.enum(["single", "multiple"]), description: z.string().trim().max(500).regex(/^[^\u0000]*$/).optional() }).strict(),
  ]),
  service: serviceFields.refine(serviceFits, serviceFitsMessage),
}).strict();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const range = z
  .object({ start: time, end: time })
  .strict()
  .refine(
    (v) => v.start < v.end,
    "La hora final debe ser posterior a la inicial.",
  );
const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .pipe(
    z
      .string()
      .regex(
        /^\+?[1-9]\d{6,14}$/,
        "Escribe un WhatsApp válido con indicativo de país.",
      ),
  );
const publicPhone = z.string().trim().transform((value, context) => {
  const normalized = colombianPhone(value);
  if (normalized) return normalized;
  if (value.startsWith("+") && !value.startsWith("+57")) return value;
  context.addIssue({ code: "custom", message: "Escribe los 10 dígitos de tu número de WhatsApp, sin indicativo de país." });
  return z.NEVER;
}).pipe(phone);
export const emailSchema = z.string().trim().max(254, "El correo debe tener máximo 254 caracteres.").pipe(
  z.email({ error: "Escribe un correo electrónico válido." }),
);
export const bookingSchema = z
  .object({
    key: z.string().uuid(),
    name: z.string().trim().min(2).max(100),
    phone: publicPhone,
    email: emailSchema,
    services: z.array(z.string().min(1).max(80)).min(1).max(MAX_SELECTED_SERVICES),
    quantities: quantitiesSchema.optional(),
    start: z.iso.datetime({ offset: true }),
    depositCOP: amount.default(0),
    consent: z.literal(true),
  })
  .strict().refine(v => Object.keys(v.quantities || {}).every(id => v.services.includes(id)), "La cantidad debe corresponder a un servicio seleccionado.");
export const settingsSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    capacity: z.number().int().min(0).max(50),
    enabled: z.boolean(),
    leadHours: z.number().int().min(0).max(168),
    horizonDays: z.number().int().min(1).max(90),
    stepMin: z
      .number()
      .int()
      .min(5)
      .max(120)
      .refine((v) => 1440 % v === 0),
    bufferMin: z.number().int().min(0).max(120),
    weekly: z
      .array(
        z
          .object({
            day: z.number().int().min(1).max(7),
            intervals: z.array(range).max(4),
          })
          .strict(),
      )
      .length(7)
      .refine((v) => new Set(v.map((d) => d.day)).size === 7)
      .refine(
        (v) =>
          v.every((d) =>
            d.intervals.every((i, n) =>
              d.intervals.every(
                (j, m) => n === m || i.end <= j.start || j.end <= i.start,
              ),
            ),
          ),
        "Los intervalos del día no pueden cruzarse.",
      ),
    blocks: z
      .array(
        z
          .object({
            id: z.string().min(1).max(80),
            date: z.iso.date(),
            start: time,
            end: time,
            label: z.string().trim().max(120),
          })
          .strict()
          .refine((v) => v.start < v.end),
      )
      .max(500),
  })
  .strict()
  .refine(
    (v) =>
      !v.enabled ||
      (v.capacity > 0 && v.weekly.some((d) => d.intervals.length)),
    "Configura cupos y al menos un horario antes de activar.",
  );
export const recordSchema = z
  .object({
    id: z.string().optional(),
    appointmentId: z.string().nullable(),
    name: z.string().trim().min(2).max(100),
    phone,
    date: z.iso.date(),
    collectedCOP: amount,
    lines: z
      .array(
        z
          .object({
            serviceId: z.string(),
            baseCOP: amount.optional(),
            extraCOP: amount,
            employeeId: z.string().nullable(),
            quantity: quantity.optional(),
          })
          .strict(),
      )
      .min(1)
      .max(MAX_SELECTED_SERVICES),
    reason: z.string().trim().min(3).max(300),
  })
  .strict();
const commands = [
  catalogCreateSchema,
  z.object({
    type: z.literal("appointment"), id: z.string().optional(), key: z.uuid(),
    name: z.string().trim().min(2).max(100), phone,
    start: z.iso.datetime({ offset: true }),
    lines: z.array(z.object({ serviceId: z.string().min(1).max(80), employeeId: z.string().nullable(), quantity: quantity.optional() }).strict()).min(1).max(MAX_SELECTED_SERVICES),
    reason: z.string().trim().min(3).max(300),
  }).strict(),
  z.object({ type: z.literal("assign-all"), appointmentId: z.string(), employeeId: z.string().nullable() }).strict(),
  z.object({ type: z.literal("settings"), settings: settingsSchema }).strict(),
  z
    .object({
      type: z.literal("employee"),
      id: z.string().optional(),
      name: z.string().trim().min(2).max(80),
      active: z.boolean(),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal("catalog"),
      service: catalogServiceSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal("assign"),
      appointmentId: z.string(),
      lineId: z.string(),
      employeeId: z.string().nullable(),
    })
    .strict(),
  z
    .object({
      type: z.literal("reschedule"),
      id: z.string(),
      start: z.iso.datetime({ offset: true }),
      reason: z.string().trim().min(3).max(300),
    })
    .strict(),
  z
    .object({
      type: z.literal("cancel"),
      id: z.string(),
      reason: z.string().trim().min(3).max(300),
    })
    .strict(),
  z
    .object({
      type: z.literal("payment"),
      id: z.string(),
      status: z.enum(["verified", "rejected", "pending"]),
    })
    .strict(),
  z.object({ type: z.literal("record"), record: recordSchema }).strict(),
  z.object({
    type: z.literal("collect"),
    recordId: z.string().min(1).max(100),
    key: z.uuid(),
    amountCOP: amount.refine(value => value > 0, "Ingresa un pago mayor que cero."),
  }).strict(),
  z
    .object({
      type: z.literal("annul"),
      id: z.string(),
      reason: z.string().trim().min(3).max(300),
    })
    .strict(),
] as const;
export const commandSchema = z
  .object({
    revision: z.number().int().min(0),
    command: z.discriminatedUnion("type", commands),
  })
  .strict();
export type AdminCommand = z.infer<typeof commandSchema>["command"];
