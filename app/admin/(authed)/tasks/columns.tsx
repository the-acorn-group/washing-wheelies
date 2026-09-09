import Link from "next/link";
// The task table's shape, shared by page.tsx and loading.tsx.

import type { Column } from "../_components/data-table";
import type { Task } from "@/lib/crm-types";
import { formatDay, relativeDay } from "@/lib/admin-ui";
import { RemoveTaskButton, TaskCheckbox } from "./task-controls";

/** A due date that has passed on a task nobody has ticked. */
export function isOverdue(task: Task, now: string): boolean {
  return task.doneAt === null && task.dueOn !== "" && task.dueOn <= now;
}

export function TaskTitle({ task }: { task: Task }) {
  return (
    <span className={task.doneAt ? "text-(--brand-forest-deep)/45 line-through" : "font-medium"}>
      {task.title}
    </span>
  );
}

export function taskColumns(now: string): Column<Task>[] {
  return [
    {
      key: "done",
      header: "",
      className: "w-8",
      cell: (task) => <TaskCheckbox id={task.id} done={task.doneAt !== null} />,
    },
    {
      key: "title",
      header: "Task",
      cell: (task) => (
        <>
          <TaskTitle task={task} />
          {task.detail && (
            <span className="block text-[13px] text-(--brand-forest-deep)/60">{task.detail}</span>
          )}
        </>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      cell: (task) =>
        task.customerId ? (
          <Link href={`/admin/customers/${task.customerId}`} className="hover:underline">
            {task.customerName || `#${task.customerId}`}
          </Link>
        ) : (
          <span className="text-(--brand-forest-deep)/40">-</span>
        ),
    },
    {
      key: "due",
      header: "Due",
      className: "whitespace-nowrap",
      cell: (task) =>
        task.dueOn ? (
          <>
            <span className={isOverdue(task, now) ? "font-medium text-rose-700" : ""}>
              {formatDay(task.dueOn)}
            </span>
            <span className="block text-[12.5px] text-(--brand-forest-deep)/55">
              {relativeDay(task.dueOn, now)}
            </span>
          </>
        ) : (
          <span className="text-(--brand-forest-deep)/40">-</span>
        ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (task) => <RemoveTaskButton id={task.id} />,
    },
  ];
}

export const TASK_COLUMNS = taskColumns("");
