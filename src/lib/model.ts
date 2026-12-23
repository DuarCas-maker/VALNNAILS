export const ZONE = "America/Bogota";
export const CATEGORIES = [
  "Polygel",
  "Soft gel",
  "Semipermanente",
  "Base rubber",
  "Tradicional",
  "Ondulado de pestañas",
  "Depilación",
  "Remiendos",
] as const;
export type Category = string;
export interface UnitSettings {
  singular: string;
  plural: string;
  max: number;
  name?: string;
}
export interface ServiceCategory {
  id: string;
  name: string;
  selection: "single" | "multiple";
  description?: string;
  imageId?: string;
}
export interface Service {
  id: string;
  category: Category;
  name: string;
  baseCOP: number;
  durationMin: number;
  active: boolean;
  unit?: UnitSettings;
}
export interface Employee {
  id: string;
  name: string;
  active: boolean;
  color?: string;
}
export interface TimeRange {
  start: string;
  end: string;
}
export interface WeekDay {
  day: number;
  intervals: TimeRange[];
}
export interface DateBlock extends TimeRange {
  id: string;
  date: string;
  label: string;
}
export interface Settings {
  name: string;
  capacity: number;
  enabled: boolean;
  leadHours: number;
  horizonDays: number;
  stepMin: number;
  bufferMin: number;
  weekly: WeekDay[];
  blocks: DateBlock[];
}
export interface ServiceLine {
  id: string;
  serviceId: string;
  category: Category;
  name: string;
  baseCOP: number;
  durationMin: number;
  employeeId: string | null;
  quantity?: number;
  unit?: UnitSettings;
}
export interface Appointment {
  id: string;
  key: string;
  name: string;
  phone: string;
  email?: string;
  start: string;
  end: string;
  status: "confirmed" | "cancelled" | "completed";
  lines: ServiceLine[];
  conflicts: string[];
  googleEventId: string;
  createdAt: string;
  updatedAt: string;
}
export interface Payment {
  id: string;
  appointmentId: string | null;
  recordId: string | null;
  amountCOP: number;
  receiptId: string | null;
  status: "pending" | "verified" | "rejected";
  createdAt: string;
  updatedAt: string;
}
export interface RecordLine extends ServiceLine {
  extraCOP: number;
}
export interface ServiceRecord {
  id: string;
  appointmentId: string | null;
  name: string;
  phone: string;
  date: string;
  lines: RecordLine[];
  collectedCOP: number;
  status: "active" | "annulled";
  createdAt: string;
  updatedAt: string;
}
export interface Audit {
  id: string;
  entity: string;
  entityId: string;
  action: string;
  before: string;
  after: string;
  actor: string;
  at: string;
}
export interface BusyBlock {
  id: string;
  start: string;
  end: string;
}
export interface DataState {
  schemaVersion: number;
  revision: number;
  settings: Settings;
  services: Service[];
  categories?: ServiceCategory[];
  employees: Employee[];
  appointments: Appointment[];
  payments: Payment[];
  records: ServiceRecord[];
  audit: Audit[];
  busy: BusyBlock[];
  lastSyncAt: string | null;
  syncError: string | null;
}
export interface PublicInfo {
  name: string;
  services: Service[];
  categories?: ServiceCategory[];
  leadHours: number;
  horizonDays: number;
  stepMin: number;
  bufferMin: number;
  available: boolean;
  demo: boolean;
}
export interface AdminData {
  state: DataState;
  connected: boolean;
  pending: boolean;
  demo: boolean;
  email: string;
  configured: boolean;
  links: { sheet?: string; calendar?: string } | null;
  connections?: {
    storage: "google-sheets" | "supabase";
    calendarCreated: boolean;
    calendarVerifiedAt: string | null;
    supabaseConfigured?: boolean;
    supabaseReady?: boolean;
    supabaseVerifiedAt?: string | null;
  };
}
export interface GoogleEvent {
  id?: string;
  status?: string;
  etag?: string;
  summary?: string;
  description?: string;
  transparency?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  extendedProperties?: { private?: Record<string, string> };
  recurringEventId?: string;
}
export interface Receipt {
  id: string;
  bytes: Buffer;
  mime: string;
}
const safeError = Symbol.for("agenda.safe-error");
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
  ) {
    super(message);
    this.name = "AppError";
    Object.defineProperty(this, safeError, { value: true });
  }
}
export function isAppError(error: unknown): error is AppError {
  if (!error || typeof error !== "object") return false;
  const candidate = error as AppError;
  return (
    (error as Record<symbol, unknown>)[safeError] === true &&
    typeof candidate.code === "string" &&
    typeof candidate.message === "string" &&
    Number.isInteger(candidate.status) &&
    candidate.status >= 400 &&
    candidate.status <= 599
  );
}
