import { Suspense } from "react";
import Link from "next/link";
import { requireAdminSession } from "@/lib/auth";
import { countTasks, listTasks, tasksConfigured } from "@/lib/tasks";
import { today } from "@/lib/jobs";
import { buildHref, formatDay, relativeDay } from "@/lib/admin-ui";
import { DataTable, Pagination } from "../_components/data-table";
import { NotConfigured } from "../_components/page-header";
import { TableSkeleton } from "../_components/skeletons";
import { RemoveTaskButton, TaskCheckbox } from "./task-controls";
import { TASK_COLUMNS, TaskTitle, isOverdue, taskColumns } from "./columns";
import { AddTask, STATES, StateTabs, TasksHeader, type StateKey } from "./chrome";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
function filterFor(view: StateKey) {
  return view === "overdue"
    ? ({ overdueOnly: true } as const)
    : ({ state: view === "" ? ("" as const) : view } as const);
}

// The add-task form is the first thing you want on this page and needs no data,
// so it renders straight away while the list streams in behind it. Nothing
// above the table waits on anything, including the session, which is checked
// inside Rows before a task is read.
export default async function AdminTasks({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const view: StateKey = params.view && params.view in STATES ? (params.view as StateKey) : "open";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const configured = tasksConfigured();

  return (
    <>
      <TasksHeader />

      {!configured ? (
        <NotConfigured>
          Tasks are stored in Postgres, so set{" "}
          <code className="font-mono text-[13px]">DATABASE_URL</code> in Vercel and redeploy.
        </NotConfigured>
      ) : (
        <>
          <AddTask />

          <StateTabs view={view} />

          <Suspense fallback={<TableSkeleton columns={TASK_COLUMNS} rows={6} />}>
            <Rows view={view} page={page} />
          </Suspense>
        </>
      )}
    </>
  );
}

async function Rows({ view, page }: { view: StateKey; page: number }) {
  await requireAdminSession();
  const filter = filterFor(view);
  const [tasks, total] = await Promise.all([
    listTasks({ ...filter, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    countTasks(filter),
  ]);
  const now = today();

  return (
    <>
      <DataTable
        rows={tasks}
        columns={taskColumns(now)}
        rowKey={(task) => task.id}
        empty={view === "done" ? "Nothing ticked off yet." : "No tasks here. Enjoy the quiet."}
        card={(task) => (
          <div className="flex items-start gap-3">
            <TaskCheckbox id={task.id} done={task.doneAt !== null} />
            <div className="min-w-0 flex-1">
              <p>
                <TaskTitle task={task} />
              </p>
              {task.detail && (
                <p className="text-[13px] text-(--brand-forest-deep)/60">{task.detail}</p>
              )}
              <p className="mt-1 text-[12.5px]">
                <span
                  className={
                    isOverdue(task, now)
                      ? "font-medium text-rose-700"
                      : "text-(--brand-forest-deep)/55"
                  }
                >
                  {task.dueOn
                    ? relativeDay(task.dueOn, now) || formatDay(task.dueOn)
                    : "No due date"}
                </span>
                {task.customerId && (
                  <>
                    {" · "}
                    <Link
                      href={`/admin/customers/${task.customerId}`}
                      className="text-(--brand-forest-deep)/70 hover:underline"
                    >
                      {task.customerName || `#${task.customerId}`}
                    </Link>
                  </>
                )}
              </p>
            </div>
            <RemoveTaskButton id={task.id} />
          </div>
        )}
      />

      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        href={(next) =>
          buildHref("/admin/tasks", { view: view === "open" ? "" : view }, { page: next })
        }
      />
    </>
  );
}
