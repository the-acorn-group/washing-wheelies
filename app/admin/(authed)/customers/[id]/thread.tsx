import { formatDate } from "@/lib/admin-ui";
import type { Message } from "@/lib/messages-types";

// The conversation, oldest first so it reads like one. Threads here are short
// (a few messages about access or a date), so there's no scroll box: the page
// scrolls, which keeps the composer reachable and the view transitions clean.

export function MessageThread({ messages }: { messages: Message[] }) {
  if (messages.length === 0) {
    return (
      <p className="mt-3 text-[14px] text-(--brand-forest-deep)/60">
        No messages yet. Anything you send here lands in their inbox, and their
        reply comes back to this thread.
      </p>
    );
  }

  return (
    <ol className="mt-4 space-y-3">
      {messages.map((message) => {
        const outbound = message.direction === "out";
        return (
          <li
            key={message.id}
            className={`max-w-[85%] rounded-lg px-3.5 py-2.5 ${
              outbound
                ? "ml-auto bg-(--brand-forest-deep) text-white"
                : "mr-auto bg-black/5 text-(--brand-forest-deep)"
            }`}
          >
            <p className="text-[14.5px] whitespace-pre-line break-words">{message.body}</p>
            <p
              className={`mt-1.5 text-[11.5px] ${
                outbound ? "text-white/60" : "text-(--brand-forest-deep)/55"
              }`}
            >
              {outbound ? message.authorName || "Sent" : message.authorName || "Customer"}
              {" · "}
              {formatDate(message.createdAt)}
              {/* Where an inbound message came from: their mail client, or the
                  reply page. Worth knowing when a reply looks truncated. */}
              {!outbound && message.channel === "web" && " · via reply page"}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
