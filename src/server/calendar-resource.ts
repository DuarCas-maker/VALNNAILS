import { AppError } from "@/lib/model";
import type { Resources } from "./google";

export interface CalendarResourcePort {
  read(): Promise<Resources | null>;
  save(resources: Resources): Promise<void>;
  create(name: string): Promise<{ id: string }>;
  status(error: unknown): number | undefined;
}

export async function prepareCalendarResource(port: CalendarResourcePort, name: string) {
  const resources = (await port.read()) || { spreadsheetId: "", calendarId: "", folderId: "" };
  if (resources.calendarId) return resources;
  if (resources.calendarSetupPending)
    throw new AppError("CALENDAR_UNCERTAIN", "La creación anterior quedó sin confirmar. Revisa Google antes de volver a preparar el calendario.", 409);
  resources.calendarSetupPending = true;
  await port.save(resources);
  let created: { id: string };
  try { created = await port.create(name); }
  catch (error) {
    const status = port.status(error);
    if (status && status >= 400 && status < 500 && status !== 408) {
      resources.calendarSetupPending = false;
      await port.save(resources);
    }
    throw error;
  }
  if (!created.id)
    throw new AppError("CALENDAR_UNCERTAIN", "Google no confirmó el identificador del calendario. Revisa la cuenta antes de reintentar.", 503);
  resources.calendarId = created.id;
  resources.calendarSetupPending = false;
  await port.save(resources);
  return resources;
}
