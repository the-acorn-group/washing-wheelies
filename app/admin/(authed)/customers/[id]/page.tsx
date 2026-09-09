import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PLAN_LABELS, binsToSummary, getCustomer, listActivities } from "@/lib/crm";
import { addDays, listJobsForCustomer, today } from "@/lib/jobs";
import { listTasksForCustomer } from "@/lib/tasks";
import {
  ACTIVITY_LABELS,
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  formatDate,
  formatDay,
  money,
  relativeDay,
} from "@/lib/admin-ui";
import { DetailsForm, NoteForm } from "./editor";
import { MarkRead, MessageComposer } from "./message-form";
import { MessageThread } from "./thread";
import { countUnreadForCustomer, inboundEmailConfigured, listMessages } from "@/lib/messages";
import { requireAdminSession } from "@/lib/auth";
import { EmptyNote, Panel } from "../../_components/data-table";
import {
  BookJobForm,
  JobPaidToggle,
  JobStatusSelect,
  RemoveJobButton,
} from "../../schedule/job-controls";
import { AddTaskForm, RemoveTaskButton, TaskCheckbox } from "../../tasks/task-controls";
import { CustomerTags } from "../tag-controls";
import {
  BackLink,
  CleansLoading,
  FigureGrid,
  FigureTile,
  FigureValue,
  FigureValuePlaceholder,
  FiguresLoading,
  HistoryLoading,
  MessagesLoading,
  TasksLoading,
} from "./chrome";

export const dynamic = "force-dynamic";

export default async function AdminCustomer({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id) || id < 1) notFound();

  // Only the customer row is awaited here: it decides the title, the 404 and
  // what the edit form is seeded with. The thread, the cleans, the tasks and
  // the history each stream behind their own boundary, so one slow list never
  // holds the whole record hostage.
  //
  // The session check runs alongside it rather than in front of it, so the two
  // round trips overlap. requireAdminSession() still redirects before anything
  // renders; getCustomer's result is simply thrown away in that case.
  const [, customer] = await Promise.all([requireAdminSession(), getCustomer(id)]);
  if (!customer) notFound();

  const now = today();
  const displayName =
    customer.businessName || customer.name || customer.email || `Customer #${customer.id}`;

  return (
    <>
      <BackLink />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-[1.7rem] leading-tight font-semibold tracking-tight break-all">
          {displayName}
        </h1>
        <span
          className={`inline-block rounded-full px-2.5 py-1 text-[12.5px] font-medium ${STATUS_BADGE_CLASSES[customer.status]}`}
        >
          {STATUS_LABELS[customer.status]}
        </span>
        {customer.kind === "commercial" && (
          <span className="rounded-sm bg-black/5 px-1.5 py-0.5 text-[11px] uppercase tracking-wider text-(--brand-forest-deep)/60">
            Commercial
          </span>
        )}
      </div>
      <p className="mt-1 text-[13.5px] text-(--brand-forest-deep)/55">
        Ref {customer.ref || "-"} · added {formatDate(customer.createdAt)}
      </p>

      <Suspense fallback={<FiguresLoading />}>
        <Figures customerId={customer.id} perClean={customer.totalPerClean} plan={customer.plan} />
      </Suspense>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Suspense fallback={<MessagesLoading />}>
            <Messages customerId={customer.id} email={customer.email} />
          </Suspense>

          <Suspense fallback={<CleansLoading />}>
            <Cleans customerId={customer.id} perClean={customer.totalPerClean} now={now} />
          </Suspense>

          <DetailsForm customer={customer} />

          <Panel title="Booking">
            <dl className="mt-3 space-y-2.5 text-[14.5px]">
              <Row label="Bins">{binsToSummary(customer.bins)}</Row>
              <Row label="Plan">{PLAN_LABELS[customer.plan]}</Row>
              <Row label="Per clean">
                {customer.totalPerClean > 0 ? money(customer.totalPerClean) : "-"}
              </Row>
              <Row label="Collection day">{customer.collectionDay || "-"}</Row>
            </dl>
          </Panel>
        </div>

        <div className="space-y-5 lg:col-span-2">
          <Panel title="Tags">
            <div className="mt-3">
              <CustomerTags customerId={customer.id} tags={customer.tags} />
            </div>
          </Panel>

          <Suspense fallback={<TasksLoading />}>
            <Tasks customerId={customer.id} now={now} />
          </Suspense>

          <NoteForm customerId={customer.id} />

          <Suspense fallback={<HistoryLoading />}>
            <History customerId={customer.id} />
          </Suspense>
        </div>
      </div>
    </>
  );
}

async function Messages({ customerId, email }: { customerId: number; email: string }) {
  const [messages, unread] = await Promise.all([
    listMessages(customerId),
    countUnreadForCustomer(customerId),
  ]);

  return (
    <Panel
      title="Messages"
      action={
        <p className="text-[12.5px] text-(--brand-forest-deep)/55">
          {email
            ? inboundEmailConfigured()
              ? "They can reply by email or on their reply link"
              : "They reply on the link in the email"
            : "Add an email address to message this customer"}
        </p>
      }
    >
      {/* Opening the thread is reading it — but only once it is actually on
          screen, which is why this sits inside the boundary. */}
      <MarkRead customerId={customerId} unread={unread} />
      <MessageThread messages={messages} />
      {email && <MessageComposer customerId={customerId} />}
    </Panel>
  );
}

function Figures({
  customerId,
  perClean,
  plan,
}: {
  customerId: number;
  perClean: number;
  plan: keyof typeof PLAN_LABELS;
}) {
  return (
    <FigureGrid>
      {/* Straight off the customer row, so it never waits. */}
      <FigureTile label="Per clean">
        <FigureValue value={perClean > 0 ? money(perClean) : "-"} hint={PLAN_LABELS[plan]} />
      </FigureTile>
      <FigureTile label="Collected">
        <Suspense fallback={<FigureValuePlaceholder />}>
          <Collected customerId={customerId} />
        </Suspense>
      </FigureTile>
      <FigureTile label="Owed">
        <Suspense fallback={<FigureValuePlaceholder />}>
          <Owed customerId={customerId} />
        </Suspense>
      </FigureTile>
      <FigureTile label="Next clean">
        <Suspense fallback={<FigureValuePlaceholder />}>
          <NextClean customerId={customerId} />
        </Suspense>
      </FigureTile>
    </FigureGrid>
  );
}

// Money actually collected versus money still owed, from this customer's own
// cleans. The two together are the answer to "are they up to date?".
// listJobsForCustomer is cache()d, so these three share one query.
async function Collected({ customerId }: { customerId: number }) {
  const done = (await listJobsForCustomer(customerId)).filter((job) => job.status === "done");
  const collected = done.filter((job) => job.paid).reduce((sum, job) => sum + job.price, 0);
  return (
    <FigureValue
      value={money(collected)}
      hint={`${done.length} clean${done.length === 1 ? "" : "s"} done`}
    />
  );
}

async function Owed({ customerId }: { customerId: number }) {
  const done = (await listJobsForCustomer(customerId)).filter((job) => job.status === "done");
  const owed = done.filter((job) => !job.paid).reduce((sum, job) => sum + job.price, 0);
  return (
    <FigureValue
      value={money(owed)}
      hint={owed > 0 ? "unpaid cleans" : "all settled"}
      tone={owed > 0 ? "warn" : "plain"}
    />
  );
}

async function NextClean({ customerId }: { customerId: number }) {
  const jobs = await listJobsForCustomer(customerId);
  // listJobsForCustomer is newest-first, so the soonest upcoming clean is the
  // last of the upcoming ones.
  const upcoming = jobs.filter((job) => job.status === "scheduled" && job.scheduledFor >= today());
  const next = upcoming[upcoming.length - 1];
  return (
    <FigureValue
      value={next ? formatDay(next.scheduledFor) : "-"}
      hint={upcoming.length > 0 ? `${upcoming.length} booked` : "nothing booked"}
    />
  );
}

async function Cleans({
  customerId,
  perClean,
  now,
}: {
  customerId: number;
  perClean: number;
  now: string;
}) {
  const jobs = await listJobsForCustomer(customerId);
  // jobs[0] is the furthest-out booking, so one more round past it is the
  // natural next date to offer.
  const nextDate = jobs[0]?.scheduledFor ? addDays(jobs[0].scheduledFor, 28) : addDays(now, 7);

  return (
    <Panel title="Cleans">
      {jobs.length === 0 ? (
        <EmptyNote>No cleans booked yet.</EmptyNote>
      ) : (
        <ul className="mt-3 divide-y divide-black/5">
          {jobs.map((job) => (
            <li key={job.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{formatDay(job.scheduledFor)}</p>
                <p
                  className={`text-[12.5px] ${
                    job.status === "scheduled" && job.scheduledFor < now
                      ? "font-medium text-rose-700"
                      : "text-(--brand-forest-deep)/55"
                  }`}
                >
                  {relativeDay(job.scheduledFor, now) || job.scheduledFor}
                  {job.assignedName && ` · ${job.assignedName}`}
                </p>
              </div>
              <span className="text-[13.5px] tabular-nums text-(--brand-forest-deep)/70">
                {money(job.price)}
              </span>
              <JobStatusSelect id={job.id} status={job.status} />
              <JobPaidToggle id={job.id} paid={job.paid} disabled={job.status !== "done"} />
              <RemoveJobButton id={job.id} />
            </li>
          ))}
        </ul>
      )}
      <BookJobForm customerId={customerId} defaultDate={nextDate} defaultPrice={perClean} />
    </Panel>
  );
}

async function Tasks({ customerId, now }: { customerId: number; now: string }) {
  const tasks = await listTasksForCustomer(customerId);
  const open = tasks.filter((task) => task.doneAt === null);

  return (
    <Panel
      title="Tasks"
      action={
        open.length > 0 ? (
          <span className="text-[12.5px] text-(--brand-forest-deep)/55">{open.length} open</span>
        ) : undefined
      }
    >
      {tasks.length === 0 ? (
        <EmptyNote>Nothing to chase for this customer.</EmptyNote>
      ) : (
        <ul className="mt-3 divide-y divide-black/5">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-start gap-3 py-2.5">
              <TaskCheckbox id={task.id} done={task.doneAt !== null} />
              <div className="min-w-0 flex-1">
                <p
                  className={`text-[14px] ${task.doneAt ? "text-(--brand-forest-deep)/45 line-through" : ""}`}
                >
                  {task.title}
                </p>
                {task.dueOn && (
                  <p className="text-[12.5px] text-(--brand-forest-deep)/55">
                    {relativeDay(task.dueOn, now) || formatDay(task.dueOn)}
                  </p>
                )}
              </div>
              <RemoveTaskButton id={task.id} />
            </li>
          ))}
        </ul>
      )}
      <AddTaskForm customerId={customerId} compact />
    </Panel>
  );
}

async function History({ customerId }: { customerId: number }) {
  const activities = await listActivities(customerId);
  return (
    <Panel title="History">
      {activities.length === 0 ? (
        <EmptyNote>Nothing here yet.</EmptyNote>
      ) : (
        <ol className="mt-4 space-y-4">
          {activities.map((a) => (
            <li key={a.id} className="border-l-2 border-black/10 pl-3.5">
              <p className="text-[12.5px] text-(--brand-forest-deep)/55">
                <span className="font-medium uppercase tracking-wider">
                  {ACTIVITY_LABELS[a.type] ?? a.type}
                </span>
                {" · "}
                {formatDate(a.createdAt)}
              </p>
              {a.summary && <p className="mt-1 text-[14px] font-medium">{a.summary}</p>}
              {a.detail && (
                <p className="mt-1 text-[13.5px] whitespace-pre-line text-(--brand-forest-deep)/70">
                  {a.detail}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-(--brand-forest-deep)/60">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}
