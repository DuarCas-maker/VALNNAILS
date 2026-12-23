import fs from "node:fs/promises";
import lockfile from "proper-lockfile";
import { DateTime } from "luxon";
import { randomUUID, createHash } from "node:crypto";
import { initialState } from "@/lib/catalog";
import { prepareAppointment, sameAppointment } from "@/lib/admin-appointment";
import { validateAdminAppointmentStart } from "@/lib/appointment-time";
import { appointmentHasStarted, FUTURE_CHECKOUT_MESSAGE } from "@/lib/appointment-checkout";
import { recordTotals } from "@/lib/finance";
import { withServiceQuantity } from "@/lib/service-quantity";
import { catalogCategories, normalizedCatalogName } from "@/lib/catalog-rules";
import { catalogCreateSchema, catalogServiceSchema } from "@/lib/validation";
import { upgradedCatalog, CATALOG_UPGRADE_ID } from "@/lib/catalog-upgrade";
import {
  employeeConflicts,
  refreshConflicts,
  selectServices,
  slotProblems,
  snapshot,
  totalDuration,
} from "@/lib/domain";
import {
  AppError,
  type Appointment,
  type DataState,
  type Receipt,
  type ServiceRecord,
} from "@/lib/model";
import type { AdminCommand } from "@/lib/validation";
import { runtime } from "./config";
import { atomicJson, dataPath, readJson } from "./local-files";
import { eventTime, provider, removeJournal, type Provider } from "./provider";
import { enqueueBookingEmail } from "./mail-queue";
type Effect =
  | { kind: "event"; appointment: Appointment }
  | { kind: "cancel"; id: string }
  | { kind: "booking-email"; id: string }
  | { kind: "receipt"; id: string; mime: string; bytes: string };
interface Journal {
  state: DataState;
  effects: Effect[];
}
export function audit(
  state: DataState,
  entity: string,
  entityId: string,
  action: string,
  before: unknown,
  after: unknown,
  actor: string,
) {
  state.audit.push({
    id: randomUUID(),
    entity,
    entityId,
    action,
    before: JSON.stringify(before ?? null),
    after: JSON.stringify(after ?? null),
    actor,
    at: new Date().toISOString(),
  });
}
export class Engine {
  private state: DataState = initialState();
  private tail: Promise<unknown> = Promise.resolve();
  private syncAt = 0;
  private pending = false;
  private loaded = false;
  public error: string | null = null;
  public connected = false;
  constructor(
    private port: Provider,
    private journalPath: string = dataPath("journal.json"),
    private enqueueEmail?: (appointmentId: string) => Promise<void>,
  ) {}
  private async ensureReady() {
    this.connected = await this.port.ready();
    if (!this.connected)
      throw new AppError(
        "NOT_CONNECTED",
        runtime().storageProvider === "supabase"
          ? "Falta conectar Supabase antes de habilitar reservas."
          : "Prepara la conexión de Google desde administración.",
        503,
      );
    if (!this.loaded) {
      this.state = await this.port.read();
      this.loaded = true;
    }
  }
  async initialize() {
    try {
      await this.ensureReady();
      await this.recover();
      const services = runtime().demo || process.env.NODE_ENV !== "development"
        ? upgradedCatalog(this.state) : null;
      if (services) {
        const next = structuredClone(this.state);
        next.services = services;
        audit(next, "catálogo", CATALOG_UPGRADE_ID, "Polygel y Remiendos habilitados", this.state.services, services, "Sistema");
        await this.commit(next);
      }
    } catch {
      this.connected = false;
      this.error = runtime().storageProvider === "supabase"
        ? "Revisa las conexiones de Supabase y Google. Las reservas permanecen cerradas."
        : "La conexión de Google está pendiente o necesita revisión.";
    }
    return this;
  }
  async exclusive<T>(work: () => Promise<T>): Promise<T> {
    const next = this.tail.then(work, work);
    this.tail = next.catch(() => {});
    return next;
  }
  async view() {
    return this.exclusive(async () => {
      try {
        await this.ensureReady();
        if (this.error || Date.now() - this.syncAt > 60000) {
          await this.recover();
          await this.syncLocked();
        }
      } catch {
        this.connected = false;
        this.error =
          runtime().storageProvider === "supabase"
            ? "Revisa las conexiones de Supabase y Google. Las reservas permanecen cerradas."
            : "No se pudo completar la sincronización. Revisa Google y vuelve a intentarlo.";
      }
      const state = structuredClone(this.state);
      state.syncError = this.error || state.syncError;
      return {
        state,
        connected: this.connected && !this.pending,
        pending: this.pending,
      };
    });
  }
  private async effects(effects: Effect[]) {
    for (const effect of effects) {
      if (effect.kind === "event") await this.port.upsert(effect.appointment);
      if (effect.kind === "cancel") await this.port.cancel(effect.id);
      if (effect.kind === "booking-email") await this.enqueueEmail?.(effect.id);
      if (effect.kind === "receipt")
        await this.port.upload({
          id: effect.id,
          mime: effect.mime,
          bytes: Buffer.from(effect.bytes, "base64"),
        });
    }
  }
  private async finish(journal: Journal) {
    const remote = await this.port.read();
    if (remote.revision === journal.state.revision - 1) {
      await this.effects(journal.effects);
      await this.port.write(journal.state);
    } else if (remote.revision !== journal.state.revision)
      throw new AppError(
        "RECOVERY_CONFLICT",
        "La recuperación requiere revisar la versión de los registros.",
        503,
      );
    this.state = journal.state;
    if (this.journalPath === dataPath("journal.json")) {
      await atomicJson(dataPath("cache.json"), this.state);
      await removeJournal();
    } else {
      await fs.unlink(this.journalPath);
    }
    this.pending = false;
    this.error = null;
  }
  private async recover() {
    const journal = await readJson<Journal>(this.journalPath);
    if (journal) {
      this.pending = true;
      await this.finish(journal);
    }
  }
  private async commit(next: DataState, effects: Effect[] = []) {
    next.revision = this.state.revision + 1;
    const journal = { state: next, effects };
    await atomicJson(this.journalPath, journal);
    this.pending = true;
    try {
      await this.finish(journal);
    } catch {
      this.error =
        "Hay una operación pendiente de recuperar. Reintenta la sincronización.";
      throw new AppError(
        "OPERATION_PENDING",
        "No se pudo confirmar la operación. Reintenta sin cambiar los datos; evitaremos duplicados.",
        503,
      );
    }
  }
  private async syncLocked() {
    if (!this.connected) return;
    if (runtime().demo) {
      this.syncAt = Date.now();
      return;
    }
    const changes = await this.port.changes(),
      next = structuredClone(this.state);
    let changed = false;
    for (const event of changes.events) {
      const item = next.appointments.find((a) => a.googleEventId === event.id);
      if (!item) continue;
      const before = structuredClone(item);
      if (event.status === "cancelled" && item.status === "confirmed") {
        item.status = "cancelled";
        changed = true;
      } else if (event.status !== "cancelled" && item.status === "confirmed") {
        const start = eventTime(event.start),
          end = eventTime(event.end);
        if (
          start &&
          end &&
          (DateTime.fromISO(start).toMillis() !==
            DateTime.fromISO(item.start).toMillis() ||
            DateTime.fromISO(end).toMillis() !==
              DateTime.fromISO(item.end).toMillis())
        ) {
          item.start = start;
          item.end = end;
          changed = true;
        }
      }
      if (JSON.stringify(before) !== JSON.stringify(item)) {
        item.updatedAt = new Date().toISOString();
        audit(
          next,
          "cita",
          item.id,
          "Cambio desde Google",
          before,
          item,
          "Google Calendar",
        );
      }
    }
    if (changes.full) {
      const ids = new Set(changes.events.map((e) => e.id));
      for (const item of next.appointments.filter(
        (a) => a.status === "confirmed" && !ids.has(a.googleEventId),
      )) {
        const before = structuredClone(item);
        item.status = "cancelled";
        item.updatedAt = new Date().toISOString();
        audit(
          next,
          "cita",
          item.id,
          "Evento ausente en Google",
          before,
          item,
          "Google Calendar",
        );
        changed = true;
      }
    }
    if (JSON.stringify(next.busy) !== JSON.stringify(changes.busy)) {
      next.busy = changes.busy;
      changed = true;
    }
    next.lastSyncAt = new Date().toISOString();
    next.syncError = null;
    refreshConflicts(next);
    if (changed) await this.commit(next);
    else this.state = next;
    await this.port.cursor(changes.token);
    this.syncAt = Date.now();
    this.error = null;
  }
  async sync() {
    return this.exclusive(async () => {
      await this.ensureReady();
      await this.recover();
      await this.syncLocked();
      await this.port.watch();
      return structuredClone(this.state);
    });
  }
  async reload() {
    return this.exclusive(async () => {
      this.loaded = false;
      await this.ensureReady();
      return this.connected;
    });
  }
  async book(
    input: {
      key: string;
      name: string;
      phone: string;
      email: string;
      services: string[];
      quantities?: Record<string, number | undefined>;
      start: string;
      depositCOP: number;
    },
    receipt?: Omit<Receipt, "id">,
  ) {
    return this.exclusive(async () => {
      await this.ensureReady();
      await this.recover();
      await this.syncLocked();
      const existing = this.state.appointments.find((a) => a.key === input.key);
      if (existing) {
        if (
          existing.name !== input.name ||
          existing.phone !== input.phone ||
          (existing.email || "") !== input.email ||
          this.state.payments
            .filter((p) => p.appointmentId === existing.id)
            .reduce((sum, p) => sum + p.amountCOP, 0) !== input.depositCOP ||
          DateTime.fromISO(existing.start).toMillis() !==
            DateTime.fromISO(input.start).toMillis() ||
          JSON.stringify(existing.lines.map((l) => [l.serviceId, l.quantity ?? 1])) !==
            JSON.stringify(input.services.map(id => [id, input.quantities?.[id] ?? 1])) ||
          Object.keys(input.quantities || {}).some(id => id !== "remiendos" || !input.services.includes(id))
        )
          throw new AppError(
            "KEY_REUSED",
            "Inicia una nueva reserva para cambiar esos datos.",
            409,
          );
        return structuredClone(existing);
      }
      const services = selectServices(this.state, input.services, true, input.quantities),
        minutes = totalDuration(services),
        problems = slotProblems(this.state, input.start, minutes);
      if (problems.length)
        throw new AppError(
          "SLOT_UNAVAILABLE",
          problems[0] + ". Selecciona otro horario.",
          409,
        );
      if (input.depositCOP > 0 && !receipt)
        throw new AppError(
          "RECEIPT_REQUIRED",
          "Adjunta el comprobante del abono.",
        );
      const next = structuredClone(this.state),
        id = randomUUID(),
        at = new Date().toISOString(),
        item: Appointment = {
          id,
          key: input.key,
          name: input.name,
          phone: input.phone,
          email: input.email,
          start: input.start,
          end: DateTime.fromISO(input.start).plus({ minutes }).toISO()!,
          status: "confirmed",
          lines: snapshot(services),
          conflicts: [],
          googleEventId: "bk" + id.replaceAll("-", ""),
          createdAt: at,
          updatedAt: at,
        },
        effects: Effect[] = [];
      next.appointments.push(item);
      if (input.depositCOP > 0 && receipt) {
        const receiptId = await this.port.receiptId();
        next.payments.push({
          id: randomUUID(),
          appointmentId: id,
          recordId: null,
          amountCOP: input.depositCOP,
          receiptId,
          status: "pending",
          createdAt: at,
          updatedAt: at,
        });
        effects.push({
          kind: "receipt",
          id: receiptId,
          mime: receipt.mime,
          bytes: receipt.bytes.toString("base64"),
        });
      }
      audit(
        next,
        "cita",
        id,
        "Reserva creada",
        null,
        item,
        "Formulario público",
      );
      effects.push({ kind: "event", appointment: item });
      if (runtime().emailEnabled && this.enqueueEmail)
        effects.push({ kind: "booking-email", id });
      await this.commit(next, effects);
      return structuredClone(item);
    });
  }
  async command(
    expectedRevision: number,
    command: AdminCommand,
    actor: string,
    photo?: Omit<Receipt, "id">,
  ) {
    return this.exclusive(async () => {
      await this.ensureReady();
      await this.recover();
      await this.syncLocked();
      const creationIntent = command.type === "catalog-create" ? JSON.stringify({ command: catalogCreateSchema.parse(command), photo: photo ? createHash("sha256").update(photo.bytes).digest("hex") : null }) : "";
      if (command.type === "catalog-create") {
        const receipt = this.state.audit.find(item => item.entity === "catalogo-creacion" && item.entityId === command.key);
        if (receipt) {
          if (receipt.after !== creationIntent) throw new AppError("KEY_REUSED", "Esta creación ya se guardó con otros datos. Revisa el catálogo.", 409);
          return structuredClone(this.state);
        }
      }
      if (command.type === "appointment" && !command.id) {
        const existing = this.state.appointments.find(a => a.key === command.key);
        if (existing) {
          if (!sameAppointment(existing, command)) throw new AppError("KEY_REUSED", "Este agendamiento ya existe con otros datos. Revisa la agenda.", 409);
          return structuredClone(this.state);
        }
      }
      if (command.type === "collect") {
        const receipt = this.state.audit.find(item =>
          item.entity === "pago-registro" && item.entityId === command.key);
        if (receipt) {
          const saved = JSON.parse(receipt.after) as { recordId: string; amountCOP: number };
          if (saved.recordId !== command.recordId || saved.amountCOP !== command.amountCOP)
            throw new AppError("KEY_REUSED", "Este pago ya se registró con otros datos. Revisa el saldo antes de continuar.", 409);
          return structuredClone(this.state);
        }
      }
      if (expectedRevision !== this.state.revision)
        throw new AppError(
          "VERSION_CONFLICT",
          "Hay cambios más recientes. Recarga los datos antes de guardar.",
          409,
        );
      const next = structuredClone(this.state),
        effects: Effect[] = [],
        at = new Date().toISOString();
      const appointment = (id: string) => {
        const value = next.appointments.find((a) => a.id === id);
        if (!value)
          throw new AppError("NOT_FOUND", "No se encontró la cita.", 404);
        return value;
      };
      const employee = (id: string | null) => {
        if (id && !next.employees.some((e) => e.id === id && e.active))
          throw new AppError("EMPLOYEE", "Selecciona un empleado activo.");
      };
      switch (command.type) {
        case "catalog-create": {
          if (next.services.some(s => s.id === command.key)) throw new AppError("KEY_REUSED", "Esta clave ya pertenece a otro servicio.", 409);
          next.categories = catalogCategories(next);
          let category;
          if ("id" in command.category) {
            const categoryId = command.category.id;
            category = next.categories.find(c => c.id === categoryId);
            if (!category) throw new AppError("CATEGORY", "Selecciona una categoría del catálogo.");
            if (photo) throw new AppError("PHOTO", "La fotografía se añade al crear una categoría nueva.");
          } else {
            const input = command.category;
            if (next.categories.some(c => normalizedCatalogName(c.name) === normalizedCatalogName(input.name)))
              throw new AppError("CATEGORY_EXISTS", "Ya existe una categoría con ese nombre. Selecciónala para añadir una opción.", 409);
            category = { id: randomUUID(), ...input };
            if (photo) {
              const id = await this.port.receiptId();
              category = { ...category, imageId: id };
              effects.push({ kind: "receipt", id, mime: photo.mime, bytes: photo.bytes.toString("base64") });
            }
            next.categories.push(category);
            audit(next, "categoria", category.id, "Categoría creada", null, category, actor);
          }
          if (next.services.some(s => s.category === category.name && normalizedCatalogName(s.name) === normalizedCatalogName(command.service.name)))
            throw new AppError("SERVICE_EXISTS", "Ya existe una opción con ese nombre en esta categoría.", 409);
          if (category.name === "Remiendos" && command.service.unit && (command.service.unit.max !== 20 || command.service.unit.singular !== "uña" || command.service.unit.plural !== "uñas"))
            throw new AppError("UNIT", "Remiendos conserva de 1 a 20 uñas.");
          const service = catalogServiceSchema.parse({ id: command.key, category: category.name, ...command.service });
          next.services.push(service);
          audit(next, "catalogo", service.id, "Servicio creado", null, service, actor);
          audit(next, "catalogo-creacion", command.key, "Creación confirmada", null, JSON.parse(creationIntent), actor);
          break;
        }
        case "appointment": {
          const old = command.id ? appointment(command.id) : null;
          const item = prepareAppointment(next, command, randomUUID());
          audit(next, "cita", item.id, command.reason, old, item, actor);
          if (old) next.appointments[next.appointments.indexOf(old)] = item;
          else next.appointments.push(item);
          effects.push({ kind: "event", appointment: item });
          break;
        }
        case "assign-all": {
          const item = appointment(command.appointmentId);
          if (item.status !== "confirmed") throw new AppError("STATUS", "Solo se pueden asignar citas confirmadas.");
          employee(command.employeeId);
          if (item.lines.some(l => employeeConflicts(next, item, l.id, command.employeeId)))
            throw new AppError("EMPLOYEE_BUSY", "La empleada tiene otro servicio durante esta cita.", 409);
          const before = structuredClone(item);
          item.lines.forEach(l => { l.employeeId = command.employeeId; });
          item.updatedAt = at;
          audit(next, "asignacion", item.id, "Asignación de toda la cita", before, item, actor);
          break;
        }
        case "settings":
          audit(
            next,
            "configuracion",
            "general",
            "Configuración actualizada",
            next.settings,
            command.settings,
            actor,
          );
          next.settings = command.settings;
          break;
        case "catalog": {
          const index = next.services.findIndex(
            (s) => s.id === command.service.id,
          );
          if (index < 0)
            throw new AppError("SERVICE", "No se encontró el servicio.");
          if (next.services[index].category !== command.service.category)
            throw new AppError("CATEGORY", "No se puede cambiar la categoría de un servicio existente.");
          const updated = catalogServiceSchema.parse({ ...command.service, ...(command.service.unit || next.services[index].unit ? { unit: command.service.unit || next.services[index].unit } : {}) });
          if (updated.category === "Remiendos" && updated.unit && (updated.unit.max !== 20 || updated.unit.singular !== "uña" || updated.unit.plural !== "uñas"))
            throw new AppError("UNIT", "Remiendos conserva de 1 a 20 uñas.");
          audit(
            next,
            "catalogo",
            command.service.id,
            "Servicio actualizado",
            next.services[index],
            updated,
            actor,
          );
          next.services[index] = updated;
          break;
        }
        case "employee": {
          const old = command.id
            ? next.employees.find((e) => e.id === command.id)
            : null;
          if (command.id && !old)
            throw new AppError("EMPLOYEE", "No se encontró el empleado.");
          const item = {
            id: old?.id || randomUUID(),
            name: command.name,
            active: command.active,
            ...(command.color || old?.color ? { color: command.color || old?.color } : {}),
          };
          audit(
            next,
            "empleado",
            item.id,
            old ? "Empleado actualizado" : "Empleado creado",
            old,
            item,
            actor,
          );
          if (old) Object.assign(old, item);
          else next.employees.push(item);
          break;
        }
        case "assign": {
          const item = appointment(command.appointmentId),
            line = item.lines.find((l) => l.id === command.lineId);
          if (!line || item.status !== "confirmed")
            throw new AppError(
              "ASSIGNMENT",
              "La cita no permite esta asignación.",
            );
          employee(command.employeeId);
          if (employeeConflicts(next, item, line.id, command.employeeId))
            throw new AppError(
              "EMPLOYEE_BUSY",
              "Ese empleado ya tiene un servicio en ese horario.",
              409,
            );
          audit(
            next,
            "asignacion",
            line.id,
            "Empleado asignado",
            line.employeeId,
            command.employeeId,
            actor,
          );
          line.employeeId = command.employeeId;
          item.updatedAt = at;
          break;
        }
        case "reschedule": {
          const item = appointment(command.id);
          if (item.status !== "confirmed")
            throw new AppError(
              "STATUS",
              "Solo se pueden mover citas confirmadas.",
            );
          const start = validateAdminAppointmentStart(command.start),
            minutes = totalDuration(item.lines),
            problems = slotProblems(
              next,
              command.start,
              minutes,
              DateTime.now(),
              item.id,
              false,
            );
          if (problems.length)
            throw new AppError("SLOT_UNAVAILABLE", problems[0], 409);
          const before = structuredClone(item);
          item.start = command.start;
          item.end = start.plus({ minutes }).toISO()!;
          item.updatedAt = at;
          for (const line of item.lines)
            if (employeeConflicts(next, item, line.id, line.employeeId))
              throw new AppError(
                "EMPLOYEE_BUSY",
                "Un empleado asignado ya está ocupado en el nuevo horario.",
                409,
              );
          audit(next, "cita", item.id, command.reason, before, item, actor);
          effects.push({ kind: "event", appointment: item });
          break;
        }
        case "cancel": {
          const item = appointment(command.id);
          if (item.status !== "confirmed")
            throw new AppError("STATUS", "Esta cita ya no está activa.");
          const before = structuredClone(item);
          item.status = "cancelled";
          item.updatedAt = at;
          audit(next, "cita", item.id, command.reason, before, item, actor);
          effects.push({ kind: "cancel", id: item.googleEventId });
          break;
        }
        case "payment": {
          const item = next.payments.find((p) => p.id === command.id);
          if (!item) throw new AppError("PAYMENT", "No se encontró el abono.");
          const before = structuredClone(item);
          item.status = command.status;
          item.updatedAt = at;
          audit(
            next,
            "abono",
            item.id,
            "Estado del abono actualizado",
            before,
            item,
            actor,
          );
          break;
        }
        case "collect": {
          const item = next.records.find(record => record.id === command.recordId);
          if (!item || item.status !== "active")
            throw new AppError("RECORD", "No se encontró un registro activo para recibir el pago.");
          const balance = recordTotals(next, item).balance;
          if (!Number.isSafeInteger(command.amountCOP) || command.amountCOP <= 0)
            throw new AppError("PAYMENT_AMOUNT", "Ingresa un pago entero mayor que cero.");
          if (command.amountCOP > balance)
            throw new AppError("PAYMENT_BALANCE", "El pago supera el saldo pendiente. Revisa el importe recibido.", 409);
          if (item.collectedCOP + command.amountCOP > 1_000_000_000)
            throw new AppError("PAYMENT_LIMIT", "El pago acumulado no puede superar $1.000.000.000.");
          const before = { recordId: item.id, collectedCOP: item.collectedCOP };
          item.collectedCOP += command.amountCOP;
          item.updatedAt = at;
          audit(next, "pago-registro", command.key, "Pago recibido", before,
            { recordId: item.id, amountCOP: command.amountCOP, collectedCOP: item.collectedCOP,
              balanceCOP: recordTotals(next, item).balance }, actor);
          break;
        }
        case "record": {
          const data = command.record,
            existing = data.id
              ? next.records.find((r) => r.id === data.id)
              : null;
          if (data.id && !existing)
            throw new AppError("RECORD", "No se encontró el registro.");
          if (existing?.status === "annulled")
            throw new AppError(
              "RECORD",
              "Un registro anulado se conserva como historial.",
            );
          const linked = data.appointmentId
            ? appointment(data.appointmentId)
            : null;
          if (linked?.status === "cancelled")
            throw new AppError("RECORD", "La cita está cancelada.");
          if (linked && existing?.appointmentId !== linked.id && !appointmentHasStarted(linked, Date.now()))
            throw new AppError("APPOINTMENT_FUTURE", FUTURE_CHECKOUT_MESSAGE);
          if (
            linked &&
            next.records.some(
              (r) =>
                r.id !== existing?.id &&
                r.appointmentId === linked.id &&
                r.status === "active",
            )
          )
            throw new AppError(
              "RECORD_EXISTS",
              "La cita ya tiene un registro activo.",
              409,
            );
          const services = selectServices(
              next,
              data.lines.map((l) => l.serviceId),
              false,
            ),
            lines = services.map((s, i) => {
              const previous =
                  existing?.lines.find((l) => l.serviceId === s.id) ||
                  linked?.lines.find((l) => l.serviceId === s.id),
                input = data.lines[i];
              if (input.employeeId !== previous?.employeeId)
                employee(input.employeeId);
              return {
                ...withServiceQuantity(previous || snapshot([s])[0], input.quantity ?? previous?.quantity ?? 1),
                employeeId: input.employeeId,
                extraCOP: input.extraCOP,
              };
            });
          const record: ServiceRecord = {
            id: existing?.id || randomUUID(),
            appointmentId: linked?.id || null,
            name: data.name,
            phone: data.phone,
            date: data.date,
            lines,
            collectedCOP: data.collectedCOP,
            status: "active",
            createdAt: existing?.createdAt || at,
            updatedAt: at,
          };
          audit(
            next,
            "registro",
            record.id,
            data.reason,
            existing,
            record,
            actor,
          );
          if (existing) Object.assign(existing, record);
          else next.records.push(record);
          if (linked) {
            linked.status = "completed";
            linked.updatedAt = at;
          }
          break;
        }
        case "annul": {
          const item = next.records.find((r) => r.id === command.id);
          if (!item || item.status === "annulled")
            throw new AppError("RECORD", "No se encontró un registro activo.");
          const before = structuredClone(item);
          item.status = "annulled";
          item.updatedAt = at;
          audit(next, "registro", item.id, command.reason, before, item, actor);
          break;
        }
      }
      refreshConflicts(next);
      await this.commit(next, effects);
      return structuredClone(this.state);
    });
  }
  async download(id: string) {
    if (!this.state.payments.some((p) => p.receiptId === id))
      throw new AppError("NOT_FOUND", "No se encontró el comprobante.", 404);
    return this.port.download(id);
  }
  async catalogImage(categoryId: string) {
    return this.exclusive(async () => {
      await this.ensureReady();
      const category = this.state.categories?.find(c => c.id === categoryId);
      if (!category?.imageId || !this.state.services.some(s => s.active && s.category === category.name))
        throw new AppError("NOT_FOUND", "No se encontró la imagen del catálogo.", 404);
      return this.port.download(category.imageId);
    });
  }
}
const shared = globalThis as typeof globalThis & {
  agendaEngine?: Promise<Engine>;
  agendaLeaseHealthy?: boolean;
};
export async function engine(): Promise<Engine> {
  if (shared.agendaLeaseHealthy === false)
    throw new AppError(
      "LEASE_LOST",
      "La instancia perdió el acceso exclusivo. Reinicia el servicio.",
      503,
    );
  if (!shared.agendaEngine)
    shared.agendaEngine = (async () => {
      await fs.mkdir(runtime().dataDir, { recursive: true, mode: 0o700 });
      await lockfile.lock(dataPath("writer"), {
        realpath: false,
        stale: 30000,
        update: 10000,
        retries: 0,
        onCompromised: () => {
          shared.agendaLeaseHealthy = false;
        },
      });
      shared.agendaLeaseHealthy = true;
      return new Engine(provider(), dataPath("journal.json"), runtime().demo ? undefined : enqueueBookingEmail).initialize();
    })().catch((error) => {
      shared.agendaEngine = undefined;
      throw error;
    });
  return shared.agendaEngine;
}
