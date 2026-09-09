import { Suspense } from "react";
import Link from "next/link";
import { requireAdminSession } from "@/lib/auth";
import { bookSummary, crmConfigured, listRecentActivity, countCustomersByStatus } from "@/lib/crm";
import { listJobs, monthlyRevenue, scheduleSummary, today } from "@/lib/jobs";
import { listDueTasks } from "@/lib/tasks";
import { countUnreadMessages } from "@/lib/messages";
import {
  ACTIVITY_LABELS,
  formatDate,
  formatDay,
  money,
  relativeDay,
} from "@/lib/admin-ui";
import { EmptyNote, Panel } from "./_components/data-table";
import { InlineBar } from "./_components/skeletons";
import { NotConfigured, PageHeader } from "./_components/page-header";
import {
  CountPlaceholder,
  FullScheduleLink,
  GREETING,
  LatestLoading,
  NeedsYouLoading,
  PIPELINE_STATUSES,
  PipelineList,
  PipelineRow,
  STAT_TILES,
  RevenuePlaceholder,
  StatGrid,
  StatTile,
  StatValue,
  StatValuePlaceholder,
  TodaysRoundLoading,
  type StatKey,
} from "./chrome";
import { RevenueBars } from "./_components/revenue-bars";
import { JobStatusSelect } from "./schedule/job-controls";
import { TaskCheckbox } from "./tasks/task-controls";

export const dynamic = "force-dynamic";

// The CRM's front page: what is owed, what is due, and what needs a decision
// today. Everything here is a read; the actions all live one click away on the
// page that owns them.
//
// Each panel fetches its own data behind its own boundary rather than the page
// awaiting one big Promise.all. That matters here more than anywhere else: the
// dashboard touches six tables, and with a single await the whole screen waits
// on the slowest of them. Streamed, the greeting and the layout are instant and
// each card fills in as its query lands.

export default async function AdminDashboard() {
  const configured = crmConfigured();
  const now = today();

  if (!configured) {
    return (
      <>
        <PageHeader
          title={
            <Suspense fallback={GREETING}>
              <Greeting />
            </Suspense>
          }
          subtitle={formatDay(now)}
        />
        <NotConfigured>
          Create a Postgres database at{" "}
          <a href="https://neon.com" className="underline" target="_blank" rel="noreferrer">
            neon.com
          </a>
          , then set <code className="font-mono text-[13px]">DATABASE_URL</code> in Vercel and
          redeploy. Bookings, enquiries and messages will start appearing here automatically.
        </NotConfigured>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={
          <Suspense fallback={GREETING}>
            <Greeting />
          </Suspense>
        }
        subtitle={
          <>
            {formatDay(now)} ·{" "}
            <Suspense fallback={<InlineBar className="h-3.5 w-52" />}>
              <BookLine />
            </Suspense>
          </>
        }
      />

      {/* The cards are static; only the four figures wait on a query. The two
          summaries behind them are cache()d, so asking per tile is still one
          round trip each — and the schedule tiles no longer wait on the book. */}
      <StatGrid>
        {STAT_TILES.map(({ key, label, href }) => {
          const Figure = FIGURES[key];
          return (
            <StatTile key={key} label={label} href={href}>
              <Suspense fallback={<StatValuePlaceholder />}>
                <Figure />
              </Suspense>
            </StatTile>
          );
        })}
      </StatGrid>

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <Suspense fallback={<TodaysRoundLoading />}>
            <TodaysRound now={now} />
          </Suspense>
          <Suspense fallback={<RevenuePlaceholder />}>
            <Revenue />
          </Suspense>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <Suspense fallback={<NeedsYouLoading />}>
            <NeedsYou now={now} />
          </Suspense>
          <Panel title="Pipeline">
            <PipelineList>
              {PIPELINE_STATUSES.map((status) => (
                <PipelineRow key={status} status={status}>
                  <Suspense fallback={<CountPlaceholder />}>
                    <StatusCount status={status} />
                  </Suspense>
                </PipelineRow>
              ))}
            </PipelineList>
          </Panel>
          <Suspense fallback={<LatestLoading />}>
            <RecentActivity />
          </Suspense>
        </div>
      </div>
    </>
  );
}

// The only thing on this page that needs the session, so it is the only thing
// that waits for it: the fallback is the same sentence without the name, which
// reads as a whole greeting rather than as a gap.
async function Greeting() {
  const session = await requireAdminSession();
  const firstName = session.user.name.split(" ")[0] || "there";
  return `${GREETING}, ${firstName}`;
}

async function BookLine() {
  await requireAdminSession();
  const book = await bookSummary();
  return (
    <>
      {book.activeCustomers} active customers, {book.newThisMonth} new this month
    </>
  );
}

// One component per figure rather than one for the row: scheduleSummary() and
// bookSummary() are cache()d, so the three schedule tiles share a single query
// and the round-value tile no longer has to wait for it.
const FIGURES = {
  dueToday: DueToday,
  thisWeek: ThisWeek,
  owed: Owed,
  roundValue: RoundValue,
} satisfies Record<StatKey, () => Promise<React.ReactElement>>;

async function DueToday() {
  await requireAdminSession();
  const schedule = await scheduleSummary();
  return (
    <StatValue
      value={String(schedule.dueToday)}
      hint={schedule.overdue > 0 ? `${schedule.overdue} overdue` : "Nothing overdue"}
      tone={schedule.overdue > 0 ? "warn" : "plain"}
    />
  );
}

async function ThisWeek() {
  await requireAdminSession();
  const schedule = await scheduleSummary();
  return <StatValue value={String(schedule.dueThisWeek)} hint="cleans scheduled" />;
}

async function Owed() {
  await requireAdminSession();
  const { outstanding } = await scheduleSummary();
  return (
    <StatValue
      value={money(outstanding.value)}
      hint={`${outstanding.jobs} unpaid clean${outstanding.jobs === 1 ? "" : "s"}`}
      tone={outstanding.jobs > 0 ? "warn" : "plain"}
    />
  );
}

async function RoundValue() {
  await requireAdminSession();
  const book = await bookSummary();
  return (
    <StatValue
      value={money(book.perRoundValue)}
      hint={`${book.monthlyCustomers} on the 4-weekly round`}
    />
  );
}

async function TodaysRound({ now }: { now: string }) {
  await requireAdminSession();
  // Everything still open up to and including today: an overdue clean is part
  // of today's round until it is dealt with.
  const jobs = await listJobs({
    status: "scheduled",
    to: now,
    sort: "date",
    dir: "asc",
    limit: 12,
  });

  return (
    <Panel title="Today's round" action={<FullScheduleLink />}>
      {jobs.length === 0 ? (
        <EmptyNote>
          Nothing scheduled for today. Enjoy it, or top the round up from the schedule.
        </EmptyNote>
      ) : (
        <ul className="mt-3 divide-y divide-black/5">
          {jobs.map((job) => (
            <li key={job.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/customers/${job.customerId}`}
                  className="font-medium hover:underline"
                >
                  {job.customerName}
                </Link>
                <p className="text-[13px] text-(--brand-forest-deep)/60">
                  {[job.customerPostcode, formatDay(job.scheduledFor)].filter(Boolean).join(" ·")}
                  {job.scheduledFor < now && (
                    <span className="ml-1.5 font-medium text-rose-700">
                      {relativeDay(job.scheduledFor, now)}
                    </span>
                  )}
                </p>
              </div>
              <span className="text-[13.5px] tabular-nums text-(--brand-forest-deep)/70">
                {money(job.price)}
              </span>
              <JobStatusSelect id={job.id} status={job.status} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

async function Revenue() {
  await requireAdminSession();
  const [revenue, schedule] = await Promise.all([monthlyRevenue(6), scheduleSummary()]);
  return (
    <Panel title="Completed cleans">
      <RevenueBars data={revenue} />
      <p className="mt-3 text-[13px] text-(--brand-forest-deep)/55">
        {money(schedule.completedThisMonth.value)} from {schedule.completedThisMonth.jobs} clean
        {schedule.completedThisMonth.jobs === 1 ? "" : "s"} so far this month.
      </p>
    </Panel>
  );
}

async function NeedsYou({ now }: { now: string }) {
  await requireAdminSession();
  const [unread, dueTasks] = await Promise.all([countUnreadMessages(), listDueTasks(7, 6)]);

  return (
    <Panel
      title="Needs you"
      action={
        <Link
          href="/admin/tasks"
          className="text-[13.5px] text-(--brand-forest-deep)/60 hover:text-(--brand-forest-deep) hover:underline"
        >
          All tasks →
        </Link>
      }
    >
      {unread > 0 && (
        <Link
          href="/admin/inbox"
          className="mt-3 flex items-center gap-2 rounded-md bg-(--brand-forest-deep)/6 px-3 py-2.5 text-[14px] font-medium hover:bg-(--brand-forest-deep)/10"
        >
          <span className="rounded-full bg-(--brand-forest-deep) px-1.5 py-0.5 text-[11px] leading-none text-white tabular-nums">
            {unread}
          </span>
          unread {unread === 1 ? "reply" : "replies"} waiting
        </Link>
      )}
      {dueTasks.length === 0 ? (
        <p className="mt-3 text-[14px] text-(--brand-forest-deep)/60">
          {unread > 0 ? "No tasks due." : "All clear — nothing due and no unread replies."}
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-black/5">
          {dueTasks.map((task) => (
            <li key={task.id} className="flex items-start gap-3 py-2.5">
              <TaskCheckbox id={task.id} done={task.doneAt !== null} />
              <div className="min-w-0 flex-1">
                <p className="text-[14px]">{task.title}</p>
                <p className="text-[12.5px] text-(--brand-forest-deep)/55">
                  {[
                    task.dueOn
                      ? relativeDay(task.dueOn, now) || formatDay(task.dueOn)
                      : "No due date",
                    task.customerName,
                  ]
                    .filter(Boolean)
                    .join(" ·")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

async function StatusCount({ status }: { status: (typeof PIPELINE_STATUSES)[number] }) {
  await requireAdminSession();
  const counts = await countCustomersByStatus();
  return counts[status] ?? 0;
}

async function RecentActivity() {
  await requireAdminSession();
  const activity = await listRecentActivity(8);
  return (
    <Panel title="Latest">
      {activity.length === 0 ? (
        <EmptyNote>Nothing has happened yet.</EmptyNote>
      ) : (
        <ol className="mt-3 space-y-3">
          {activity.map((entry) => (
            <li key={entry.id} className="border-l-2 border-black/10 pl-3">
              <p className="text-[12px] text-(--brand-forest-deep)/50">
                <span className="font-medium uppercase tracking-wider">
                  {ACTIVITY_LABELS[entry.type] ?? entry.type}
                </span>
                {" ·"}
                {formatDate(entry.createdAt)}
              </p>
              <p className="text-[13.5px]">
                <Link
                  href={`/admin/customers/${entry.customerId}`}
                  className="font-medium hover:underline"
                >
                  {entry.customerName}
                </Link>
                {entry.summary && (
                  <span className="text-(--brand-forest-deep)/70"> — {entry.summary}</span>
                )}
              </p>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
