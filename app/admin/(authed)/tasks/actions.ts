"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth";
import { createTask, deleteTask, updateTask } from "@/lib/tasks";
import type { SaveState } from "../../actions";

// Task mutations. Tasks surface on the dashboard, their own page and the
// customer they belong to, so each change revalidates all three.

function revalidateTask(customerId?: number | null) {
  revalidatePath("/admin");
  revalidatePath("/admin/tasks");
  if (customerId) revalidatePath(`/admin/customers/${customerId}`);
}

export async function addTask(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { error: "Give the task a title." };

  const rawCustomer = String(formData.get("customerId") ?? "");
  const customerId = Number.parseInt(rawCustomer, 10);

  try {
    const task = await createTask({
      title,
      detail: String(formData.get("detail") ?? ""),
      dueOn: String(formData.get("dueOn") ?? ""),
      customerId: Number.isInteger(customerId) && customerId > 0 ? customerId : null,
    });
    if (!task) return { error: "Couldn't save that task." };
    revalidateTask(task.customerId);
  } catch (err) {
    console.error("[admin] add task failed", err);
    return { error: "Couldn't save that task, is the database reachable?" };
  }

  return { savedAt: Date.now() };
}

/** Tick or untick, from the checkbox on any of the three surfaces. */
export async function setTaskDone(id: number, done: boolean) {
  await requireAdminSession();
  if (!Number.isInteger(id) || id < 1) return;
  try {
    await updateTask(id, { done: Boolean(done) });
    revalidateTask();
  } catch (err) {
    console.error("[admin] task tick failed", err);
  }
}

export async function removeTask(_prev: SaveState, formData: FormData): Promise<SaveState> {
  await requireAdminSession();
  const id = Number.parseInt(String(formData.get("id") ?? ""), 10);
  if (!Number.isInteger(id) || id < 1) return { error: "Bad task id." };

  try {
    await deleteTask(id);
    revalidateTask();
  } catch (err) {
    console.error("[admin] delete task failed", err);
    return { error: "Couldn't delete that task." };
  }
  return { savedAt: Date.now() };
}
