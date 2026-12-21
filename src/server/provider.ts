import fs from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { initialState } from "@/lib/catalog";
import {
  AppError,
  type Appointment,
  type DataState,
  type GoogleEvent,
  type Receipt,
} from "@/lib/model";
import { runtime } from "./config";
import { atomicJson, dataPath, readJson } from "./local-files";
import * as google from "./google";
import { createSupabaseProvider } from "./supabase-provider";
export interface Provider {
  ready(): Promise<boolean>;
  read(): Promise<DataState>;
  write(state: DataState): Promise<void>;
  upsert(appointment: Appointment): Promise<void>;
  cancel(id: string): Promise<void>;
  receiptId(): Promise<string>;
  upload(receipt: Receipt): Promise<void>;
  download(id: string): Promise<{ mime: string; bytes: Buffer }>;
  changes(): Promise<{
    events: GoogleEvent[];
    token?: string;
    full: boolean;
    busy: { id: string; start: string; end: string }[];
  }>;
  cursor(token?: string): Promise<void>;
  watch(): Promise<void>;
}
export function provider(): Provider {
  if (runtime().demo)
    return {
      ready: async () => true,
      read: async () =>
        (await readJson<DataState>(dataPath("demo-records.json"))) ||
        initialState(true),
      write: (state) => atomicJson(dataPath("demo-records.json"), state),
      upsert: async () => {},
      cancel: async () => {},
      receiptId: async () => randomUUID(),
      upload: (receipt) =>
        atomicJson(dataPath("receipt-" + receipt.id + ".json"), {
          mime: receipt.mime,
          bytes: receipt.bytes.toString("base64"),
        }),
      download: async (id) => {
        const file = await readJson<{ mime: string; bytes: string }>(
          dataPath("receipt-" + id + ".json"),
        );
        if (!file)
          throw new AppError(
            "NOT_FOUND",
            "No se encontró el comprobante.",
            404,
          );
        return { mime: file.mime, bytes: Buffer.from(file.bytes, "base64") };
      },
      changes: async () => ({ events: [], full: false, busy: [] }),
      cursor: async () => {},
      watch: async () => {},
    };
  const calendar = legacyGoogleProvider();
  return runtime().storageProvider === "supabase" ? createSupabaseProvider(calendar) : calendar;
}

export function pendingSupabaseProvider(): Provider {
  const unavailable = async (): Promise<never> => {
    throw new AppError("STORAGE_PENDING", "Falta conectar Supabase antes de registrar citas o comprobantes.", 503);
  };
  return {
    ready: async () => false,
    read: async () => initialState(),
    write: unavailable,
    upsert: unavailable,
    cancel: unavailable,
    receiptId: unavailable,
    upload: unavailable,
    download: unavailable,
    changes: async () => ({ events: [], full: false, busy: [] }),
    cursor: unavailable,
    watch: async () => {},
  };
}

function legacyGoogleProvider(): Provider {
  return {
    ready: google.googleReady,
    read: google.readGoogleState,
    write: google.writeGoogleState,
    upsert: google.upsertGoogleEvent,
    cancel: google.deleteGoogleEvent,
    receiptId: google.receiptId,
    upload: google.uploadGoogleReceipt,
    download: google.downloadGoogleReceipt,
    changes: async () => {
      const changes = await google.calendarChanges(),
        r = await google.resources();
      if (!r) throw new AppError("NOT_CONNECTED", "Conecta Google.", 503);
      const now = new Date(),
        start = new Date(now.getTime() - 86400_000).toISOString(),
        end = new Date(now.getTime() + 92 * 86400_000).toISOString(),
        q = new URLSearchParams({
          singleEvents: "true",
          timeMin: start,
          timeMax: end,
          maxResults: "2500",
        }),
        events: GoogleEvent[] = [];
      let page: string | undefined;
      do {
        if (page) q.set("pageToken", page);
        const response = await google.requestGoogle<{
          items?: GoogleEvent[];
          nextPageToken?: string;
        }>(
          "https://www.googleapis.com/calendar/v3/calendars/" +
            encodeURIComponent(r.calendarId) +
            "/events?" +
            q,
        );
        events.push(...(response.items || []));
        page = response.nextPageToken;
      } while (page);
      const busy = events
        .filter(
          (e) =>
            e.status !== "cancelled" &&
            e.transparency !== "transparent" &&
            !e.extendedProperties?.private?.agendaBookingId,
        )
        .map((e) => ({
          id: e.id!,
          start: eventTime(e.start),
          end: eventTime(e.end),
        }))
        .filter((e) => e.id && e.start && e.end);
      return { ...changes, busy };
    },
    cursor: google.saveSyncToken,
    watch: google.renewWatch,
  };
}
export function eventTime(value: GoogleEvent["start"]) {
  if (value?.dateTime) return value.dateTime;
  if (value?.date) return value.date + "T00:00:00-05:00";
  return "";
}
export async function removeJournal() {
  try {
    await fs.unlink(dataPath("journal.json"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}
