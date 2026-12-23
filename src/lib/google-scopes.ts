export type StorageProvider = "google-sheets" | "supabase";
export const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.app.created";
export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
export const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";

export function googleScopes(storage: StorageProvider, emailEnabled = false) {
  return ["openid", "email", "profile", CALENDAR_SCOPE,
    ...(storage === "google-sheets" ? [DRIVE_SCOPE] : []),
    ...(emailEnabled ? [GMAIL_SEND_SCOPE] : [])];
}

export function hasRequiredGoogleScopes(scope: string, storage: StorageProvider) {
  const granted = new Set(scope.split(/\s+/));
  return granted.has(CALENDAR_SCOPE) &&
    (storage !== "google-sheets" || granted.has(DRIVE_SCOPE));
}
