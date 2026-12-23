export type MailJobStatus = "pending" | "sending" | "sent" | "failed" | "uncertain" | "skipped";
export interface MailJob {
  id: string;
  kind: "confirmation" | "digest";
  reference: string;
  status: MailJobStatus;
  attempts: number;
  nextAttemptAt: number;
  createdAt: string;
  sentAt?: string;
  errorCode?: string;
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
  issues: MailJob[];
}
