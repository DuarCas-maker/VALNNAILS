import { OAuth2Client, type Credentials } from "google-auth-library";
import { randomUUID } from "node:crypto";
import {
  AppError,
  type Appointment,
  type DataState,
  type GoogleEvent,
  type Receipt,
} from "@/lib/model";
import { runtime, googleConfigured } from "./config";
import { readPrivate, savePrivate } from "./local-files";
import { encodeTables, decodeTables, type Cell } from "./sheets-codec";
import { prepareCalendarResource } from "./calendar-resource";
import { calendarEventContent } from "./calendar-event";
export interface Resources {
  spreadsheetId: string;
  calendarId: string;
  folderId: string;
  initialized?: boolean;
  calendarVerifiedAt?: string;
  calendarSetupPending?: boolean;
  syncToken?: string;
  watch?: { id: string; token: string; resourceId: string; expiration: number };
}
export const oauthClient = () => {
  const c = runtime();
  return new OAuth2Client({
    clientId: c.clientId,
    clientSecret: c.clientSecret,
    redirectUri: c.appUrl + "/api/auth/callback",
    transporterOptions: { timeout: 15000, retry: false },
  });
};
let credentialWrites: Promise<void> = Promise.resolve();
export function storeCredentials(tokens: Credentials) {
  const write = credentialWrites.then(async () => {
    const previous = await readPrivate<Credentials>("google-credentials.json");
    await savePrivate("google-credentials.json", {
      ...previous,
      ...tokens,
      refresh_token: tokens.refresh_token || previous?.refresh_token,
    });
  });
  credentialWrites = write.catch(() => {});
  return write;
}
export async function resources() {
  return readPrivate<Resources>("google-resources.json");
}
export function googleStatus(error: unknown) {
  return (error as { response?: { status?: number } })?.response?.status;
}
export async function requestGoogle<T>(
  url: string,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  data?: unknown,
  headers?: Record<string, string>,
  options: { binary?: boolean; retryable?: boolean } = {},
): Promise<T> {
  if (!googleConfigured())
    throw new AppError(
      "GOOGLE_CONFIG",
      "Configura las credenciales de Google.",
      503,
    );
  const credentials = await readPrivate<Credentials>("google-credentials.json");
  if (!credentials?.refresh_token)
    throw new AppError(
      "GOOGLE_LOGIN",
      "Conecta de nuevo la cuenta administradora de Google.",
      503,
    );
  const client = oauthClient();
  client.setCredentials(credentials);
  let tokenError: unknown,
    refreshWrite = Promise.resolve();
  client.on("tokens", (tokens) => {
    refreshWrite = storeCredentials(tokens).catch((error) => {
      tokenError = error;
    });
  });
  const retryable =
    method !== "POST" ||
    options.retryable ||
    url.endsWith(":batchUpdate") ||
    (!!data &&
      typeof data === "object" &&
      !Buffer.isBuffer(data) &&
      "id" in data);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await client.request<T>({
        url,
        method,
        data,
        headers,
        timeout: 15000,
        retry: false,
        responseType: options.binary ? "arraybuffer" : "json",
      });
      await refreshWrite;
      if (tokenError)
        throw new AppError(
          "CREDENTIAL_STORE",
          "No se pudieron conservar las credenciales renovadas. Revisa el almacenamiento.",
          503,
        );
      return response.data;
    } catch (error) {
      const status = googleStatus(error);
      if (
        retryable &&
        (!status || status === 429 || status >= 500) &&
        attempt < 2
      ) {
        await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
        continue;
      }
      throw error;
    }
  }
  throw new Error("GOOGLE_RETRY_EXHAUSTED");
}
export async function googleReady() {
  return !!(
    googleConfigured() &&
    (await resources())?.initialized &&
    (await readPrivate<Credentials>("google-credentials.json"))?.refresh_token
  );
}
export async function googleCalendarReady() {
  return !!(googleConfigured() && (await resources())?.calendarId &&
    (await readPrivate<Credentials>("google-credentials.json"))?.refresh_token);
}
const root = "https://www.googleapis.com/calendar/v3/calendars/";
function eventsUrl(r: Resources) {
  return root + encodeURIComponent(r.calendarId) + "/events";
}
export async function setupGoogleCalendar(name: string): Promise<Resources> {
  return prepareCalendarResource({
    read: resources,
    save: (value) => savePrivate("google-resources.json", value),
    create: (summary) => requestGoogle<{ id: string }>(root.slice(0, -1), "POST", {
      summary, timeZone: "America/Bogota", description: "Citas y bloqueos de VALNNAILS",
    }),
    status: googleStatus,
  }, name);
}

export async function verifyGoogleCalendar() {
  const r = await resources();
  if (!r?.calendarId)
    throw new AppError("CALENDAR_PENDING", "Prepara primero el calendario de VALNNAILS.", 409);
  const calendar = await requestGoogle<{ id: string; timeZone?: string }>(
    root + encodeURIComponent(r.calendarId),
  );
  if (calendar.id !== r.calendarId)
    throw new AppError("CALENDAR_ACCESS", "No se pudo comprobar el calendario configurado.", 503);
  r.calendarVerifiedAt = new Date().toISOString();
  await savePrivate("google-resources.json", r);
  return r.calendarVerifiedAt;
}

export async function setupGoogle(state: DataState): Promise<Resources> {
  const r = await setupGoogleCalendar(state.settings.name);
  if (!r.folderId) {
    const result = await requestGoogle<{ id: string }>(
      "https://www.googleapis.com/drive/v3/files",
      "POST",
      {
        name: "Comprobantes - " + state.settings.name,
        mimeType: "application/vnd.google-apps.folder",
      },
    );
    r.folderId = result.id;
    await savePrivate("google-resources.json", r);
  }
  if (!r.spreadsheetId) {
    const result = await requestGoogle<{ spreadsheetId: string }>(
      "https://sheets.googleapis.com/v4/spreadsheets",
      "POST",
      {
        properties: {
          title: state.settings.name + " · Registros",
          locale: "es_CO",
          timeZone: "America/Bogota",
        },
        sheets: encodeTables(state).map((table, i) => ({
          properties: {
            sheetId: i,
            title: table.title,
            gridProperties: {
              rowCount: 1000,
              columnCount: 32,
              frozenRowCount: 1,
            },
          },
        })),
      },
    );
    r.spreadsheetId = result.spreadsheetId;
    await savePrivate("google-resources.json", r);
  }
  if (!r.initialized) {
    await writeGoogleState(state);
    r.initialized = true;
    await savePrivate("google-resources.json", r);
  }
  return r;
}
export async function readGoogleState(): Promise<DataState> {
  const r = await resources();
  if (!r?.spreadsheetId)
    throw new AppError(
      "NOT_CONNECTED",
      "Prepara el espacio de Google desde administración.",
      503,
    );
  const titles = [
      "Catalogo",
      "Empleados",
      "Configuracion",
      "Citas",
      "ServiciosCita",
      "Abonos",
      "Registros",
      "ServiciosRegistro",
      "Bloqueos",
      "BloqueosGoogle",
      "Auditoria",
      "Meta",
    ],
    query = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE" });
  for (const title of titles) query.append("ranges", "'" + title + "'!A:AF");
  const result = await requestGoogle<{
    valueRanges: { range: string; values?: Cell[][] }[];
  }>(
    "https://sheets.googleapis.com/v4/spreadsheets/" +
      r.spreadsheetId +
      "/values:batchGet?" +
      query,
  );
  return decodeTables(
    titles.map((title, i) => ({
      title,
      rows: result.valueRanges[i]?.values || [],
    })),
  );
}
export async function writeGoogleState(state: DataState) {
  const r = await resources();
  if (!r?.spreadsheetId)
    throw new AppError("NOT_CONNECTED", "Falta preparar Google Sheets.", 503);
  const tables = encodeTables(state),
    meta = await requestGoogle<{
      sheets: {
        properties: {
          sheetId: number;
          title: string;
          gridProperties: { rowCount: number };
        };
      }[];
    }>(
      "https://sheets.googleapis.com/v4/spreadsheets/" +
        r.spreadsheetId +
        "?fields=sheets(properties(sheetId,title,gridProperties))",
    ),
    requests: unknown[] = [];
  for (const table of tables) {
    const info = meta.sheets.find(
      (s) => s.properties.title === table.title,
    )?.properties;
    if (!info) throw new Error("SHEET_MISSING");
    const count = Math.max(
      info.gridProperties.rowCount,
      table.rows.length + 100,
    );
    if (count !== info.gridProperties.rowCount)
      requests.push({
        updateSheetProperties: {
          properties: {
            sheetId: info.sheetId,
            gridProperties: { rowCount: count },
          },
          fields: "gridProperties.rowCount",
        },
      });
    requests.push({
      updateCells: {
        range: {
          sheetId: info.sheetId,
          startRowIndex: 0,
          endRowIndex: count,
          startColumnIndex: 0,
          endColumnIndex: 32,
        },
        rows: table.rows.map((row) => ({
          values: row.map((value) => ({
            userEnteredValue:
              typeof value === "number"
                ? { numberValue: value }
                : typeof value === "boolean"
                  ? { boolValue: value }
                  : { stringValue: String(value) },
          })),
        })),
        fields: "userEnteredValue",
      },
    });
  }
  await requestGoogle(
    "https://sheets.googleapis.com/v4/spreadsheets/" +
      r.spreadsheetId +
      ":batchUpdate",
    "POST",
    { requests },
  );
}
export interface GoogleEventDependencies {
  readResources: typeof resources;
  request: typeof requestGoogle;
}
export async function upsertGoogleEvent(
  appointment: Appointment,
  { readResources, request }: GoogleEventDependencies = {
    readResources: resources,
    request: requestGoogle,
  },
) {
  const r = await readResources();
  if (!r)
    throw new AppError("NOT_CONNECTED", "Falta conectar Google Calendar.", 503);
  const body = {
    id: appointment.googleEventId,
    ...calendarEventContent(appointment),
    start: { dateTime: appointment.start, timeZone: "America/Bogota" },
    end: { dateTime: appointment.end, timeZone: "America/Bogota" },
    transparency: "opaque",
    extendedProperties: { private: { agendaBookingId: appointment.id } },
  };
  try {
    const existing = await request<GoogleEvent>(
      eventsUrl(r) + "/" + appointment.googleEventId,
    );
    if (existing.status === "cancelled")
      throw new AppError(
        "GOOGLE_CANCELLED",
        "El evento fue eliminado en Google. Revisa la cita.",
        409,
      );
    if (
      existing.start?.dateTime === appointment.start &&
      existing.end?.dateTime === appointment.end &&
      existing.summary === body.summary &&
      existing.description === body.description
    )
      return;
    await request(
      eventsUrl(r) + "/" + appointment.googleEventId,
      "PATCH",
      body,
    );
  } catch (error) {
    if (googleStatus(error) !== 404) throw error;
    try {
      await request(eventsUrl(r), "POST", body);
    } catch (createError) {
      if (googleStatus(createError) !== 409) throw createError;
      const existing = await request<GoogleEvent>(
        eventsUrl(r) + "/" + appointment.googleEventId,
      );
      if (
        existing.extendedProperties?.private?.agendaBookingId !== appointment.id
      )
        throw new Error("EVENT_ID_CONFLICT");
    }
  }
}
export async function deleteGoogleEvent(eventId: string) {
  const r = await resources();
  if (!r)
    throw new AppError("NOT_CONNECTED", "Falta conectar Google Calendar.", 503);
  try {
    await requestGoogle(eventsUrl(r) + "/" + eventId, "DELETE");
  } catch (error) {
    if (![404, 410].includes(googleStatus(error) || 0)) throw error;
  }
}
export async function calendarChanges(): Promise<{
  events: GoogleEvent[];
  token?: string;
  full: boolean;
}> {
  const r = await resources();
  if (!r)
    throw new AppError("NOT_CONNECTED", "Falta conectar Google Calendar.", 503);
  let token = r.syncToken,
    full = !token;
  for (let reset = 0; reset < 2; reset++) {
    const events: GoogleEvent[] = [];
    let page: string | undefined;
    try {
      do {
        const q = new URLSearchParams({
          maxResults: "2500",
          showDeleted: "true",
          singleEvents: "false",
        });
        if (token) q.set("syncToken", token);
        if (page) q.set("pageToken", page);
        const response = await requestGoogle<{
          items?: GoogleEvent[];
          nextPageToken?: string;
          nextSyncToken?: string;
        }>(eventsUrl(r) + "?" + q);
        events.push(...(response.items || []));
        page = response.nextPageToken;
        if (!page) return { events, token: response.nextSyncToken, full };
      } while (page);
    } catch (error) {
      if (googleStatus(error) === 410 && token) {
        token = undefined;
        full = true;
        continue;
      }
      throw error;
    }
  }
  throw new Error("CALENDAR_SYNC_FAILED");
}
export async function saveSyncToken(token?: string) {
  const r = await resources();
  if (r) {
    r.syncToken = token;
    await savePrivate("google-resources.json", r);
  }
}
export async function renewWatch() {
  const r = await resources();
  if (!r || !runtime().appUrl.startsWith("https:")) return;
  if (r.watch && r.watch.expiration > Date.now() + 3600_000) return;
  const id = randomUUID(),
    token = randomUUID() + randomUUID(),
    result = await requestGoogle<{
      id: string;
      resourceId: string;
      expiration: string;
    }>(eventsUrl(r) + "/watch", "POST", {
      id,
      type: "web_hook",
      address: runtime().appUrl + "/api/google/webhook",
      token,
      expiration: String(Date.now() + 6 * 86400_000),
    });
  const old = r.watch;
  r.watch = {
    id,
    token,
    resourceId: result.resourceId,
    expiration: Number(result.expiration),
  };
  await savePrivate("google-resources.json", r);
  if (old) {
    try {
      await requestGoogle(
        "https://www.googleapis.com/calendar/v3/channels/stop",
        "POST",
        { id: old.id, resourceId: old.resourceId },
      );
    } catch {
      /* Old channel expires automatically. */
    }
  }
}
export async function receiptId() {
  const result = await requestGoogle<{ ids: string[] }>(
    "https://www.googleapis.com/drive/v3/files/generateIds?count=1&space=drive&type=files",
  );
  return result.ids[0];
}
export async function uploadGoogleReceipt(receipt: Receipt) {
  const r = await resources();
  if (!r)
    throw new AppError("NOT_CONNECTED", "Falta conectar Google Drive.", 503);
  const boundary = "agenda-" + randomUUID(),
    meta = JSON.stringify({
      id: receipt.id,
      name: "comprobante-" + receipt.id,
      mimeType: receipt.mime,
      parents: [r.folderId],
    }),
    data = Buffer.concat([
      Buffer.from(
        "--" +
          boundary +
          "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
          meta +
          "\r\n--" +
          boundary +
          "\r\nContent-Type: " +
          receipt.mime +
          "\r\n\r\n",
      ),
      receipt.bytes,
      Buffer.from("\r\n--" + boundary + "--"),
    ]);
  try {
    await requestGoogle(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
      "POST",
      data,
      { "Content-Type": "multipart/related; boundary=" + boundary },
      { retryable: true },
    );
  } catch (error) {
    if (googleStatus(error) !== 409) throw error;
  }
}
export async function downloadGoogleReceipt(id: string) {
  const meta = await requestGoogle<{ mimeType: string }>(
    "https://www.googleapis.com/drive/v3/files/" +
      encodeURIComponent(id) +
      "?fields=mimeType",
  );
  const bytes = await requestGoogle<ArrayBuffer>(
    "https://www.googleapis.com/drive/v3/files/" +
      encodeURIComponent(id) +
      "?alt=media",
    "GET",
    undefined,
    undefined,
    { binary: true },
  );
  return { mime: meta.mimeType, bytes: Buffer.from(bytes) };
}
