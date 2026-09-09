"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import {
  JOB_STATUSES,
  createJob,
  deleteJob,
  generateUpcomingJobs,
  getJob,
  isValidDate,
  updateJob,
  type JobStatus,
} from "@/lib/jobs";
import type { SaveState } from "../../actions";

// Job mutations. The proxy already gates every /admin URL, but server actions
// are network endpoints in their own right, so each re-checks the session.

function parseJobStatus(value: unknown): JobStatus {
  const status = String(value ?? "");
  return (JOB_STATUSES as readonly string[]).includes(status)
    ? (status as JobStatus)
    : "scheduled";
}

/** Every surface a job appears on, so a change on one is visible on the rest. */
function revalidateJob(customerId?: number) {
  revalidatePath("/admin");
  revalidatePath("/admin/schedule");
  if (customerId) revalidatePath(`/admin/customers/${customerId}`);
}

export async function bookJob(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const customerId = Number.parseInt(String(formData.get("customerId") ?? ""), 10);
  const scheduledFor = String(formData.get("scheduledFor") ?? "");
  const rawPrice = String(formData.get("price") ?? "").trim();

  if (!Number.isInteger(customerId) || customerId < 1) return { error: "Bad customer id." };
  if (!isValidDate(scheduledFor)) return { error: "Pick a date for the clean." };

  try {
    const job = await createJob({
      customerId,
      scheduledFor,
      // Blank means "whatever they are worth today", which createJob resolves.
      price: rawPrice === "" ? undefined : Number.parseInt(rawPrice, 10) || 0,
      notes: String(formData.get("notes") ?? "").trim(),
    });
    if (!job) return { error: "That clean is already booked for this customer." };
  } catch (err) {
    console.error("[admin] book job failed", err);
    return { error: "Couldn't book that, is the database reachable?" };
  }

  revalidateJob(customerId);
  return { savedAt: Date.now() };
}

export async function setJobStatus(id: number, status: string) {
  await requireAdminSession();
  if (!Number.isInteger(id) || id < 1) return;
  try {
    const job = await getJob(id);
    await updateJob(id, { status: parseJobStatus(status) });
    revalidateJob(job?.customerId);
  } catch (err) {
    console.error("[admin] job status change failed", err);
  }
}

export async function setJobPaid(id: number, paid: boolean) {
  await requireAdminSession();
  if (!Number.isInteger(id) || id < 1) return;
  try {
    const job = await getJob(id);
    await updateJob(id, { paid: Boolean(paid) });
    revalidateJob(job?.customerId);
  } catch (err) {
    console.error("[admin] job payment change failed", err);
  }
}

export async function rescheduleJob(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const id = Number.parseInt(String(formData.get("id") ?? ""), 10);
  const scheduledFor = String(formData.get("scheduledFor") ?? "");
  if (!Number.isInteger(id) || id < 1) return { error: "Bad job id." };
  if (!isValidDate(scheduledFor)) return { error: "Pick a date." };

  try {
    const job = await getJob(id);
    await updateJob(id, { scheduledFor });
    revalidateJob(job?.customerId);
  } catch (err) {
    console.error("[admin] reschedule failed", err);
    return { error: "Couldn't move that clean." };
  }
  return { savedAt: Date.now() };
}

export async function removeJob(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const id = Number.parseInt(String(formData.get("id") ?? ""), 10);
  if (!Number.isInteger(id) || id < 1) return { error: "Bad job id." };

  try {
    const job = await getJob(id);
    await deleteJob(id);
    revalidateJob(job?.customerId);
  } catch (err) {
    console.error("[admin] delete job failed", err);
    return { error: "Couldn't remove that clean." };
  }
  return { savedAt: Date.now() };
}

/**
 * Top the round back up for every active 4-weekly customer. Idempotent (the
 * unique index on customer + day absorbs re-runs), so the button is safe to
 * press twice.
 */
export async function topUpRound(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const weeks = Number.parseInt(String(formData.get("weeks") ?? "8"), 10) || 8;

  let added = 0;
  try {
    added = await generateUpcomingJobs(Math.min(26, Math.max(1, weeks)));
  } catch (err) {
    console.error("[admin] round generation failed", err);
    return { error: "Couldn't generate the round, is the database reachable?" };
  }

  revalidateJob();
  return { savedAt: Date.now(), message: added === 0 ? "Already up to date." : `Booked ${added} clean${added === 1 ? "" : "s"}.` };
}
