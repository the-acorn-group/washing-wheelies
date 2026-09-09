import { InlineBar } from "../_components/skeletons";

// The inbox title bar. The unread count on the right depends on the
// conversations, so it streams; the heading itself never does.
export function InboxHeader({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <h1 className="text-[1.7rem] leading-tight font-semibold tracking-tight">Inbox</h1>
      {children}
    </div>
  );
}

/** Placeholder for the unread line. */
export function UnreadPlaceholder() {
  return <InlineBar className="h-3.5 w-48" />;
}
