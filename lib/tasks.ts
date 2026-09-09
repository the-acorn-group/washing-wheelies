import "server-only";

import { and, asc, count, desc, eq, isNotNull, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { getDb, dbConfigured } from "./db";
import { activities, customers, tasks, user } from "./db/schema";
import type { Task } from "./crm-types";
import { isValidDate, today } from "./jobs";

// Follow-ups. A task either hangs off a customer (chase last month's £15, ring
// about the side gate) or stands alone (order more brushes). Open tasks with a
// due date drive the dashboard's "needs attention" list.

export { type Task } from "./crm-types";

export function tasksConfigured(): boolean {
  return dbConfigured();
}

export const TASK_TITLE_MAX_LENGTH = 200;

type TaskRow = typeof tasks.$inferSelect;

function rowToTask(row: TaskRow, customerName = "", assignedName = ""): Task {
  return {
    id: row.id,
    title: row.title,
    detail: row.detail,
    dueOn: row.dueOn ?? "",
    customerId: row.customerId,
    customerName,
    assignedUserId: row.assignedUserId,
    assignedName,
    doneAt: row.doneAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

const customerLabel = sql<string>`coalesce(nullif(${customers.businessName}, ''), nullif(${customers.name}, ''), ${customers.email})`;

export type TaskFilter = {
  /** "open" (the default view), "done", or "" for everything. */
  state?: "open" | "done" | "";
  /** Open tasks due on or before today. */
  overdueOnly?: boolean;
  customerId?: number;
  assignedUserId?: string;
  limit?: number;
  offset?: number;
};

function taskWhere(filter: TaskFilter): SQL | undefined {
  const where: SQL[] = [];
  if (filter.state === "open") where.push(isNull(tasks.doneAt));
  if (filter.state === "done") where.push(isNotNull(tasks.doneAt));
  if (filter.overdueOnly) {
    where.push(isNull(tasks.doneAt));
    where.push(lte(tasks.dueOn, today()));
  }
  if (filter.customerId) where.push(eq(tasks.customerId, filter.customerId));
  if (filter.assignedUserId) where.push(eq(tasks.assignedUserId, filter.assignedUserId));
  return where.length ? and(...where) : undefined;
}

/**
 * Tasks in working order: open ones first, soonest due first, and undated
 * ones last. Postgres sorts NULLs last on ASC by default, which is exactly
 * the "no due date means no urgency" behaviour we want.
 */
export async function listTasks(filter: TaskFilter = {}): Promise<Task[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({ task: tasks, customerName: customerLabel, assignedName: user.name })
    .from(tasks)
    .leftJoin(customers, eq(customers.id, tasks.customerId))
    .leftJoin(user, eq(user.id, tasks.assignedUserId))
    .where(taskWhere(filter))
    .orderBy(asc(tasks.doneAt), asc(tasks.dueOn), desc(tasks.id))
    .limit(filter.limit ?? 200)
    .offset(filter.offset ?? 0);
  return rows.map((row) =>
    rowToTask(row.task, row.customerName ?? "", row.assignedName ?? ""),
  );
}

export async function countTasks(filter: TaskFilter = {}): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select({ n: count() }).from(tasks).where(taskWhere(filter));
  return Number(rows[0]?.n ?? 0);
}

export async function listTasksForCustomer(customerId: number): Promise<Task[]> {
  if (!Number.isInteger(customerId)) return [];
  return listTasks({ customerId, limit: 50 });
}

/** Open, due today or earlier, or due within the next week. For the dashboard. */
export async function countTasksNeedingAttention(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db
    .select({ n: count() })
    .from(tasks)
    .where(and(isNull(tasks.doneAt), lte(tasks.dueOn, today())));
  return Number(rows[0]?.n ?? 0);
}

export async function createTask(input: {
  title: string;
  detail?: string;
  dueOn?: string;
  customerId?: number | null;
  assignedUserId?: string | null;
}): Promise<Task | null> {
  const db = await getDb();
  const title = input.title.trim().slice(0, TASK_TITLE_MAX_LENGTH);
  if (!db || !title) return null;

  const dueOn = input.dueOn && isValidDate(input.dueOn) ? input.dueOn : null;
  const inserted = await db
    .insert(tasks)
    .values({
      title,
      detail: input.detail?.trim() ?? "",
      dueOn,
      customerId: input.customerId ?? null,
      assignedUserId: input.assignedUserId || null,
    })
    .returning();
  if (!inserted[0]) return null;

  if (input.customerId) {
    await db.insert(activities).values({
      customerId: input.customerId,
      type: "task",
      summary: `Task added: ${title}`,
      detail: dueOn ? `Due ${dueOn}` : "",
    });
  }
  return rowToTask(inserted[0]);
}

export async function updateTask(
  id: number,
  input: {
    title?: string;
    detail?: string;
    dueOn?: string;
    customerId?: number | null;
    assignedUserId?: string | null;
    done?: boolean;
  },
) {
  const db = await getDb();
  if (!db || !Number.isInteger(id)) return;

  const patch: Partial<typeof tasks.$inferInsert> = { updatedAt: new Date() };
  if (input.title !== undefined) {
    const title = input.title.trim().slice(0, TASK_TITLE_MAX_LENGTH);
    if (!title) return;
    patch.title = title;
  }
  if (input.detail !== undefined) patch.detail = input.detail.trim();
  if (input.dueOn !== undefined) patch.dueOn = isValidDate(input.dueOn) ? input.dueOn : null;
  if (input.customerId !== undefined) patch.customerId = input.customerId;
  if (input.assignedUserId !== undefined) patch.assignedUserId = input.assignedUserId || null;
  // Ticking a task that is already done keeps the original completion time.
  if (input.done !== undefined) {
    const existing = await db
      .select({ doneAt: tasks.doneAt })
      .from(tasks)
      .where(eq(tasks.id, id))
      .limit(1);
    patch.doneAt = input.done ? (existing[0]?.doneAt ?? new Date()) : null;
  }

  await db.update(tasks).set(patch).where(eq(tasks.id, id));
}

export async function deleteTask(id: number) {
  const db = await getDb();
  if (!db || !Number.isInteger(id)) return;
  await db.delete(tasks).where(eq(tasks.id, id));
}

/** Open tasks that are due, plus whatever is due in the next `days`. */
export async function listDueTasks(days = 7, limit = 8): Promise<Task[]> {
  const db = await getDb();
  if (!db) return [];
  const now = today();
  const [y, m, d] = now.split("-").map(Number);
  const horizon = new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
  const rows = await db
    .select({ task: tasks, customerName: customerLabel, assignedName: user.name })
    .from(tasks)
    .leftJoin(customers, eq(customers.id, tasks.customerId))
    .leftJoin(user, eq(user.id, tasks.assignedUserId))
    .where(and(isNull(tasks.doneAt), or(lte(tasks.dueOn, horizon), isNull(tasks.dueOn))))
    .orderBy(asc(tasks.dueOn), desc(tasks.id))
    .limit(limit);
  return rows.map((row) =>
    rowToTask(row.task, row.customerName ?? "", row.assignedName ?? ""),
  );
}
