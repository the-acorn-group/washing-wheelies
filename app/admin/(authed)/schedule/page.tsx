import { Suspense } from "react";
import Link from "next/link";
import { requireAdminSession } from "@/lib/auth";
import {
  JOB_STATUSES,
  addDays,
  countJobs,
  jobsConfigured,
  listJobs,
  scheduleSummary,
  startOfWeek,
  today,
  type JobStatus,
} from "@/lib/jobs";
import {
  JOB_STATUS_BADGE_CLASSES,
  JOB_STATUS_LABELS,
  buildHref,
  formatDay,
  money,
  relativeDay,
} from "@/lib/admin-ui";
import { DataTable, Pagination } from "../_components/data-table";
import { NotConfigured, PageHeader } from "../_components/page-header";
import { TableSkeleton } from "../_components/skeletons";
import { JobPaidToggle, JobStatusSelect, RemoveJobButton } from "./job-controls";
import { JOB_COLUMNS, isOverdue, jobColumns } from "./columns";
import { ScheduleHeader, SCOPES, ScopeTabs, SummaryPlaceholder, type Scope } from "./chrome";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

function windowFor(
  scope: Scope,
  now: string,
): { from?: string; to?: string; unpaidOnly?: boolean } {
  switch (scope) {
    case "today":
      return { from: now, to: now };
    case "round":
      return { to: addDays(startOfWeek(now), 6) };
    case "upcoming":
      return { from: addDays(now, 1) };
    case "overdue":
      return { to: addDays(now, -1) };
    case "unpaid":
      return { unpaidOnly: true };
    default:
      return {};
  }
}

// The page awaits only the params, so the title, the "Top up round" button and
// the scope pills are usable while the summary and the table are still loading
// behind their own boundaries. The session is verified inside those boundaries
// instead, before any job is read.
export default async function AdminSchedule({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const configured = jobsConfigured();

  const scope: Scope = params.scope && params.scope in SCOPES ? (params.scope as Scope) : "round";
  const status = (JOB_STATUSES as readonly string[]).includes(params.status ?? "")
    ? (params.status as JobStatus)
    : SCOPES[scope].status;
  const sort = (["date", "customer", "price", "status"] as const).includes(params.sort as "date")
    ? (params.sort as "date" | "customer" | "price" | "status")
    : "date";
  const dir = params.dir === "asc" ? "asc" : params.dir === "desc" ? "desc" : SCOPES[scope].dir;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const query = { scope, status: params.status ?? "", sort, dir, page };

  return (
    <>
      {configured ? (
        <ScheduleHeader
          subtitle={
            <Suspense fallback={<SummaryPlaceholder />}>
              <Summary />
            </Suspense>
          }
        />
      ) : (
        <PageHeader title="Schedule" />
      )}

      {!configured ? (
        <NotConfigured>
          Cleans are stored in Postgres, so set{" "}
          <code className="font-mono text-[13px]">DATABASE_URL</code> in Vercel and redeploy to
          start scheduling rounds.
        </NotConfigured>
      ) : (
        <>
          <ScopeTabs scope={scope} />

          <Suspense fallback={<TableSkeleton columns={JOB_COLUMNS} />}>
            <Rows scope={scope} status={status} sort={sort} dir={dir} page={page} query={query} />
          </Suspense>
        </>
      )}
    </>
  );
}

/** The one-line "3 due today · 8 this week · £120 owed" under the title. */
async function Summary() {
  await requireAdminSession();
  const summary = await scheduleSummary();
  return (
    <>
      {summary.dueToday} due today · {summary.dueThisWeek} this week ·{" "}
      {money(summary.outstanding.value)} owed
    </>
  );
}

async function Rows({
  scope,
  status,
  sort,
  dir,
  page,
  query,
}: {
  scope: Scope;
  status: JobStatus | "";
  sort: "date" | "customer" | "price" | "status";
  dir: "asc" | "desc";
  page: number;
  query: Record<string, string | number>;
}) {
  await requireAdminSession();
  const now = today();
  const filter = { ...windowFor(scope, now), status, sort, dir } as const;
  const [jobs, total] = await Promise.all([
    listJobs({ ...filter, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    countJobs(filter),
  ]);

  const href = (overrides: Record<string, string | number | undefined>) =>
    buildHref("/admin/schedule", query, { page: 1, ...overrides });

  return (
    <>
      <DataTable
        rows={jobs}
        columns={jobColumns(now)}
        rowKey={(job) => job.id}
        sort={{ by: sort, dir, href: (key, nextDir) => href({ sort: key, dir: nextDir }) }}
        empty={
          scope === "round"
            ? "Nothing left in this week's round. Press \u201cTop up round\u201d to book the next few weeks."
            : "No cleans match that view."
        }
        card={(job) => (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link
                  href={`/admin/customers/${job.customerId}`}
                  className="font-medium break-words"
                >
                  {job.customerName}
                </Link>
                <p className="text-[13px] text-(--brand-forest-deep)/60">
                  {[job.customerAddress, job.customerPostcode].filter(Boolean).join(", ")}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-medium ${JOB_STATUS_BADGE_CLASSES[job.status]}`}
              >
                {JOB_STATUS_LABELS[job.status]}
              </span>
            </div>
            <p className="mt-2 text-[13.5px]">
              <span className="font-medium">{formatDay(job.scheduledFor)}</span>
              <span
                className={
                  isOverdue(job, now)
                    ? " font-medium text-rose-700"
                    : " text-(--brand-forest-deep)/55"
                }
              >
                {" \u00b7 "}
                {relativeDay(job.scheduledFor, now) || job.scheduledFor}
              </span>
              <span className="ml-2 tabular-nums text-(--brand-forest-deep)/70">
                {money(job.price)}
              </span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <JobStatusSelect id={job.id} status={job.status} />
              <JobPaidToggle id={job.id} paid={job.paid} disabled={job.status !== "done"} />
              <span className="ml-auto">
                <RemoveJobButton id={job.id} />
              </span>
            </div>
          </>
        )}
      />

      <Pagination
        page={page}
        pageSize={PAGE_SIZE}
        total={total}
        href={(next) => buildHref("/admin/schedule", query, { page: next })}
      />
    </>
  );
}
