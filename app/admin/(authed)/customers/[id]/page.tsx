import { TransitionLink } from "../../_components/page-transition";
import { notFound } from "next/navigation";
import { PLAN_LABELS, binsToSummary, getCustomer, listActivities } from "@/lib/crm";
import {
  ACTIVITY_LABELS,
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  formatDate,
} from "@/lib/admin-ui";
import { DetailsForm, NoteForm } from "./editor";
import { MarkRead, MessageComposer } from "./message-form";
import { MessageThread } from "./thread";
import { countUnreadForCustomer, inboundEmailConfigured, listMessages } from "@/lib/messages";
import { requireAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminCustomer({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession();
  const { id: rawId } = await params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id) || id < 1) notFound();

  const [customer, activities, messages, unread] = await Promise.all([
    getCustomer(id),
    listActivities(id),
    listMessages(id),
    countUnreadForCustomer(id),
  ]);
  if (!customer) notFound();

  const displayName =
    customer.businessName || customer.name || customer.email || `Customer #${customer.id}`;

  return (
    <>
      <MarkRead customerId={customer.id} unread={unread} />
      <TransitionLink
        href="/admin"
        kind="nav-back"
        className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
      >
        ← All customers
      </TransitionLink>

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

      <div className="mt-6 grid gap-8 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-8">
          <div className="rounded-md border border-black/10 bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-semibold text-[16px]">Messages</h2>
              <p className="text-[12.5px] text-(--brand-forest-deep)/55">
                {customer.email
                  ? inboundEmailConfigured()
                    ? "They can reply by email or on their reply link"
                    : "They reply on the link in the email"
                  : "Add an email address to message this customer"}
              </p>
            </div>
            <MessageThread messages={messages} />
            {customer.email && <MessageComposer customerId={customer.id} />}
          </div>

          <DetailsForm customer={customer} />

          <div className="rounded-md border border-black/10 bg-white p-5">
            <h2 className="font-semibold text-[16px]">Booking</h2>
            <dl className="mt-3 space-y-2.5 text-[14.5px]">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-(--brand-forest-deep)/60">Bins</dt>
                <dd className="font-medium text-right">{binsToSummary(customer.bins)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-(--brand-forest-deep)/60">Plan</dt>
                <dd className="font-medium text-right">{PLAN_LABELS[customer.plan]}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-(--brand-forest-deep)/60">Per clean</dt>
                <dd className="font-medium text-right tabular-nums">
                  {customer.totalPerClean > 0 ? `£${customer.totalPerClean}` : "-"}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-5">
          <NoteForm customerId={customer.id} />

          <div className="rounded-md border border-black/10 bg-white p-5">
            <h2 className="font-semibold text-[16px]">History</h2>
            {activities.length === 0 ? (
              <p className="mt-3 text-[14px] text-(--brand-forest-deep)/60">Nothing here yet.</p>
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
                      <p className="mt-1 text-[13.5px] text-(--brand-forest-deep)/70 whitespace-pre-line">
                        {a.detail}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
