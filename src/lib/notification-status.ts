export type MailJobStatus = "pending" | "sending" | "sent" | "failed" | "uncertain" | "skipped";
export interface MailJob {
  id: string;
  kind: "confirmation" | "digest" | "test-report";
  reference: string;
  status: MailJobStatus;
  attempts: number;
  nextAttemptAt: number;
  createdAt: string;
  sentAt?: string;
  errorCode?: string;
  recipient?: string;
  template?: "confirmation";
}
export interface NotificationStatus {
  enabled: boolean;
  authorized: boolean;
  backgroundEnabled: boolean;
  demo: boolean;
  pending: number;
  sent: number;
  failed: number;
  uncertain: number;
  lastDigestAt: string | null;
  lastTestReport: Pick<MailJob, "id" | "status" | "createdAt" | "sentAt" | "template"> | null;
  issues: MailJob[];
}

export function notificationBackgroundMode(env: Record<string, string | undefined>): "shared" | "mail" | "off" {
  if (env.START_BACKGROUND_JOBS === "true") return "shared";
  return env.NODE_ENV === "production" && env.EMAIL_ENABLED === "true" ? "mail" : "off";
}
