import { TransitionLink } from "../_components/page-transition";
import { STATUS_LABELS, STATUS_BADGE_CLASSES, formatDate } from "@/lib/admin-ui";
import type { CustomerStatus } from "@/lib/crm-types";
import { requireAdminSession } from "@/lib/auth";
import {
  inboundEmailConfigured,
  listConversations,
  messagingConfigured,
} from "@/lib/messages";

export const dynamic = "force-dynamic";

// Every conversation, newest first, so a waiting reply is visible without
// knowing whose page to open. Reading and replying happen on the customer's
// page: the thread belongs next to their address, bins and history.

export default async function AdminInbox() {
  await requireAdminSession();

  const configured = messagingConfigured();
  const conversations = configured ? await listConversations() : [];
  const unread = conversations.reduce((sum, c) => sum + c.unread, 0);

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-[1.7rem] leading-tight font-semibold tracking-tight">Inbox</h1>
        <p className="text-[13.5px] text-(--brand-forest-deep)/55">
          {unread > 0
            ? `${unread} unread`
            : inboundEmailConfigured()
              ? "Replies arrive by email or from the reply link"
              : "Replies arrive from the link in each message"}
        </p>
      </div>

      {!configured ? (
        <div className="mt-6 rounded-md border border-(--ww-amber-deep)/30 bg-(--ww-amber)/10 p-5 text-[14.5px] text-(--brand-forest-deep)/85 max-w-2xl">
          <p className="font-medium text-(--brand-forest-deep)">
            The CRM database isn&rsquo;t connected yet.
          </p>
          <p className="mt-2">
            Messages are stored in Postgres, so set{" "}
            <code className="font-mono text-[13px]">DATABASE_URL</code> in Vercel and redeploy to
            start conversations.
          </p>
        </div>
      ) : conversations.length === 0 ? (
        <p className="mt-10 text-[15px] text-(--brand-forest-deep)/65">
          No conversations yet. Open a customer and send them a message to start one.
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {conversations.map((c) => (
            <li
              key={c.customerId}
              className={`relative rounded-md border bg-white p-4 transition-transform duration-150 active:scale-[0.99] hover:border-black/25 ${
                c.unread > 0 ? "border-(--brand-forest-deep)/35" : "border-black/10"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {/* Stretched link: the whole row is the tap target. */}
                  <TransitionLink
                    href={`/admin/customers/${c.customerId}`}
                    kind="nav-forward"
                    className={`break-words after:absolute after:inset-0 ${
                      c.unread > 0 ? "font-semibold" : "font-medium"
                    }`}
                  >
                    {c.name}
                  </TransitionLink>
                  {c.email && (
                    <span className="block text-[13px] text-(--brand-forest-deep)/55 break-all">
                      {c.email}
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {c.unread > 0 && (
                    <span className="rounded-full bg-(--brand-forest-deep) px-2 py-0.5 text-[12px] font-medium text-white tabular-nums">
                      {c.unread}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${
                      STATUS_BADGE_CLASSES[c.status as CustomerStatus] ?? "bg-black/5"
                    }`}
                  >
                    {STATUS_LABELS[c.status as CustomerStatus] ?? c.status}
                  </span>
                </div>
              </div>

              <p className="mt-2 text-[14px] text-(--brand-forest-deep)/75 line-clamp-2">
                {c.lastDirection === "out" && (
                  <span className="text-(--brand-forest-deep)/45">You: </span>
                )}
                {c.lastBody}
              </p>
              <p className="mt-1.5 text-[12.5px] text-(--brand-forest-deep)/50">
                {formatDate(c.lastAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
