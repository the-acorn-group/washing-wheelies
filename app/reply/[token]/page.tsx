import type { Metadata } from "next";
import { site } from "@/lib/site";
import { listMessages, threadByToken } from "@/lib/messages";
import { SiteHeader } from "../../_components/site-header";
import { SiteFooter } from "../../_components/site-footer";
import { ReplyForm } from "./reply-form";

// The customer's side of the conversation, for anyone whose mail client can't
// reply straight back to us (or who would rather not). The token in the URL
// addresses one thread and nothing else: it reads and appends to that
// conversation, and there is no account behind it.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reply to Washing Wheelies",
  // A tokenised URL must never be crawled, listed or indexed.
  robots: { index: false, follow: false },
};

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/London",
});

export default async function Reply({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const thread = await threadByToken(token);
  const messages = thread ? await listMessages(thread.customerId) : [];

  return (
    <div className="bg-white text-(--brand-forest-deep)">
      <SiteHeader />

      <section className="border-b border-black/10 bg-(--brand-cream-soft)">
        <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
          <p className="text-[13px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/55">
            {thread?.ref ? `Ref ${thread.ref}` : "Your conversation"}
          </p>
          <h1 className="mt-3 text-[2.2rem] md:text-[3rem] leading-[1.05] font-semibold tracking-tight">
            {thread ? "Reply to us" : "This link has expired"}
          </h1>
          <p className="mt-4 text-[1.05rem] leading-relaxed text-(--brand-forest-deep)/75 max-w-xl">
            {thread
              ? "Write below and it lands with the team straight away. Replying to our email works just as well."
              : "We couldn't find that conversation. It may have been an old link, or the address it belonged to has changed."}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] text-(--brand-forest-deep)/75">
            <a href={site.phoneHref} className="hover:text-(--brand-forest-deep)">
              {site.phone}
            </a>
            <a href={site.emailHref} className="hover:text-(--brand-forest-deep)">
              {site.email}
            </a>
            <span>{site.hours}</span>
          </div>
        </div>
      </section>

      {thread && (
        <section>
          <div className="mx-auto max-w-2xl px-5 py-14 md:py-20">
            {messages.length > 0 && (
              <ol className="mb-8 space-y-3">
                {messages.map((message) => {
                  const fromUs = message.direction === "out";
                  return (
                    <li
                      key={message.id}
                      className={`max-w-[85%] rounded-lg px-4 py-3 ${
                        fromUs
                          ? "mr-auto bg-(--brand-cream-soft)"
                          : "ml-auto bg-(--brand-forest-deep) text-white"
                      }`}
                    >
                      <p className="text-[15px] leading-relaxed whitespace-pre-line break-words">
                        {message.body}
                      </p>
                      <p
                        className={`mt-2 text-[12px] ${
                          fromUs ? "text-(--brand-forest-deep)/55" : "text-white/60"
                        }`}
                      >
                        {fromUs ? message.authorName || site.name : "You"}
                        {" · "}
                        {timeFormat.format(new Date(message.createdAt))}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}

            <ReplyForm token={token} />
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  );
}
