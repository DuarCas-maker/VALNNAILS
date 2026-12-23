import { AppError } from "@/lib/model";
import type { MailJob } from "@/lib/notification-status";
import { readPrivate, savePrivate } from "./local-files";

export interface MailQueueStorage {
  read(): Promise<MailJob[] | null>;
  write(jobs: MailJob[]): Promise<void>;
}

export class MailQueue {
  private jobs: MailJob[] | undefined;
  private tail: Promise<unknown> = Promise.resolve();
  constructor(private storage: MailQueueStorage) {}

  private exclusive<T>(work: () => Promise<T>): Promise<T> {
    const next = this.tail.then(work, work);
    this.tail = next.catch(() => {});
    return next;
  }
  private async load() {
    if (this.jobs) return this.jobs;
    const jobs = await this.storage.read() || [];
    // A previous process may have stopped after Gmail accepted the message.
    if (jobs.some(job => job.status === "sending")) {
      for (const job of jobs) if (job.status === "sending") {
        job.status = "uncertain";
        job.errorCode = "INTERRUPTED";
      }
      await this.storage.write(jobs);
    }
    this.jobs = jobs;
    return jobs;
  }
  async list() {
    return this.exclusive(async () => structuredClone(await this.load()));
  }
  private mutate<T>(work: (jobs: MailJob[]) => T): Promise<T> {
    return this.exclusive(async () => {
      const next = structuredClone(await this.load());
      const result = work(next);
      await this.storage.write(next);
      this.jobs = next;
      return structuredClone(result);
    });
  }
  enqueue(kind: "confirmation" | "digest", reference: string, now: number) {
    return this.enqueueJob(kind, reference, now);
  }
  enqueueTestReport(reference: string, recipient: string, now: number, template?: "confirmation") {
    return this.enqueueJob("test-report", reference, now, recipient, template);
  }
  private async enqueueJob(kind: MailJob["kind"], reference: string, now: number, recipient?: string, template?: "confirmation") {
    const id = kind + ":" + reference;
    return this.exclusive(async () => {
      const jobs = structuredClone(await this.load());
      const old = jobs.find(job => job.id === id);
      if (old) {
        if (old.recipient !== recipient || old.template !== template) throw new AppError("KEY_REUSED", "Esta prueba ya se solicitó con otro destinatario o tipo de correo.", 409);
        return old;
      }
      const job: MailJob = { id, kind, reference, status: "pending", attempts: 0,
        nextAttemptAt: now, createdAt: new Date(now).toISOString() };
      if (recipient) job.recipient = recipient;
      if (template) job.template = template;
      jobs.push(job);
      await this.storage.write(jobs);
      this.jobs = jobs;
      return structuredClone(job);
    });
  }
  async update(id: string, patch: Partial<Pick<MailJob, "status" | "attempts" | "nextAttemptAt" | "sentAt" | "errorCode">>) {
    return this.mutate(jobs => {
      const job = jobs.find(job => job.id === id);
      if (!job) throw new AppError("MAIL_NOT_FOUND", "No se encontró el correo.", 404);
      Object.assign(job, patch);
      return job;
    });
  }
  async retry(id: string, acknowledgeDuplicateRisk: boolean, now: number) {
    return this.mutate(jobs => {
      const job = jobs.find(job => job.id === id);
      if (!job) throw new AppError("MAIL_NOT_FOUND", "No se encontró el correo.", 404);
      if (job.status !== "failed" && job.status !== "uncertain")
        throw new AppError("MAIL_STATE", "Este correo no necesita un reintento manual.", 409);
      if (job.status === "uncertain" && !acknowledgeDuplicateRisk)
        throw new AppError("MAIL_REVIEW", "Revisa Enviados en Gmail y confirma que aceptas el posible duplicado antes de reintentar.", 409);
      job.status = "pending";
      job.attempts = 0;
      job.nextAttemptAt = now;
      delete job.errorCode;
      return job;
    });
  }
}

const shared = globalThis as typeof globalThis & { agendaMailQueue?: MailQueue };
export function mailQueue() {
  return shared.agendaMailQueue ||= new MailQueue({
    read: () => readPrivate<MailJob[]>("email-queue.json"),
    write: jobs => savePrivate("email-queue.json", jobs),
  });
}
export async function enqueueBookingEmail(appointmentId: string) {
  await mailQueue().enqueue("confirmation", appointmentId, Date.now());
}
