import { DateTime } from "luxon";
import { buildConfirmationEmail, buildDailyEmail, buildTestConfirmationEmail, type EmailContent } from "@/lib/email-content";
import { ZONE, type DataState } from "@/lib/model";
import type { MailJob, NotificationStatus } from "@/lib/notification-status";
import { notificationBackgroundMode } from "@/lib/notification-status";
import { runtime } from "./config";
import { engine } from "./engine";
import { classifyMailError, gmailAuthorized, sendGmail } from "./gmail";
import { mailQueue, type MailQueue } from "./mail-queue";

export interface MailWorkerOptions {
  enabled: boolean;
  demo: boolean;
  appUrl: string;
  adminEmail: string;
}
export class MailWorker {
  private running = false;
  constructor(private queue: MailQueue, private deliver: (to: string, content: EmailContent, job: MailJob, state: DataState, now: number) => Promise<void>) {}

  async run(state: DataState, now: number, options: MailWorkerOptions) {
    if (this.running || !options.enabled || options.demo) return;
    this.running = true;
    try {
      const local = DateTime.fromMillis(now, { zone: ZONE }), date = local.toISODate()!;
      if (local.hour >= 20) await this.queue.enqueue("digest", date, now);
      const jobs = await this.queue.list();
      // A write failure after network delivery also requires review in this process.
      for (const job of jobs.filter(job => job.status === "sending"))
        await this.queue.update(job.id, { status: "uncertain", errorCode: "INTERRUPTED" });
      const due = jobs.filter(job => job.status === "pending" && job.nextAttemptAt <= now)
        .sort((a, b) => (a.kind === "digest" ? 1 : 0) - (b.kind === "digest" ? 1 : 0) || a.createdAt.localeCompare(b.createdAt)).slice(0, 5);
      for (const job of due) {
        let to: string, content: EmailContent | null;
        if (job.kind === "confirmation") {
          const appointment = state.appointments.find(item => item.id === job.reference);
          // An enqueue can precede its remote commit; wait for Engine recovery.
          if (!appointment) continue;
          if (!appointment.email || appointment.status === "cancelled" || Date.parse(appointment.start) <= now) {
            await this.queue.update(job.id, { status: "skipped", errorCode: "OBSOLETE" });
            continue;
          }
          to = appointment.email;
          content = buildConfirmationEmail(appointment, state.payments, state.settings.name);
        } else if (job.kind === "test-report") {
          if (!job.recipient || Date.parse(job.createdAt) + 86400_000 <= now) {
            await this.queue.update(job.id, { status: "skipped", errorCode: "OBSOLETE" });
            continue;
          }
          to = job.recipient;
          content = job.template === "confirmation" ? buildTestConfirmationEmail(state, job.reference, now)
            : buildDailyEmail(state, now, options.appUrl, true)!;
          content.subject = "Prueba · " + content.subject;
        } else {
          if (job.reference !== date) {
            await this.queue.update(job.id, { status: "skipped", errorCode: "OBSOLETE" });
            continue;
          }
          to = options.adminEmail;
          content = buildDailyEmail(state, now, options.appUrl);
        }
        if (!content) {
          await this.queue.update(job.id, { status: "skipped", errorCode: "EMPTY" });
          continue;
        }
        await this.queue.update(job.id, { status: "sending", attempts: job.attempts + 1, errorCode: undefined });
        try {
          await this.deliver(to, content, job, state, now);
        } catch (error) {
          const failure = classifyMailError(error), attempts = job.attempts + 1;
          await this.queue.update(job.id, {
            status: failure.disposition === "retry" ? (attempts < 5 ? "pending" : "failed") : failure.disposition,
            attempts, errorCode: failure.code, nextAttemptAt: now + Math.min(3600_000, 60_000 * 2 ** (attempts - 1)),
          });
          continue;
        }
        // If persisting success fails, leave sending; never issue another POST here.
        await this.queue.update(job.id, { status: "sent", sentAt: new Date(now).toISOString() });
      }
    } finally {
      this.running = false;
    }
  }
}

const shared = globalThis as typeof globalThis & { agendaMailWorker?: MailWorker };
export async function runNotifications() {
  const config = runtime();
  if (config.demo || !config.emailEnabled || !await gmailAuthorized()) return;
  const view = await (await engine()).view();
  if (!view.connected || view.pending || view.state.syncError) return;
  const worker = shared.agendaMailWorker ||= new MailWorker(mailQueue(), (to, content, job, state, now) =>
    sendGmail(config.adminEmail, to, state.settings.name, content, job.id, now));
  await worker.run(view.state, Date.now(), { ...config, enabled: config.emailEnabled });
}
export async function notificationStatus(): Promise<NotificationStatus> {
  const config = runtime();
  const jobs = config.demo ? [] : await mailQueue().list();
  const lastTest = jobs.filter(job => job.kind === "test-report").sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return {
    enabled: config.emailEnabled, authorized: await gmailAuthorized(), demo: config.demo,
    backgroundEnabled: notificationBackgroundMode(process.env) !== "off",
    pending: jobs.filter(job => job.status === "pending" || job.status === "sending").length,
    sent: jobs.filter(job => job.status === "sent").length,
    failed: jobs.filter(job => job.status === "failed").length,
    uncertain: jobs.filter(job => job.status === "uncertain").length,
    lastDigestAt: jobs.filter(job => job.kind === "digest" && job.sentAt).map(job => job.sentAt!).sort().at(-1) || null,
    lastTestReport: lastTest ? { id: lastTest.id, status: lastTest.status, createdAt: lastTest.createdAt, sentAt: lastTest.sentAt, template: lastTest.template } : null,
    issues: jobs.filter(job => job.status === "failed" || job.status === "uncertain").sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30)
      .map(({ recipient, ...job }) => { void recipient; return job; }),
  };
}
