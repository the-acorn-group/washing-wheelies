import Link from "next/link";
import { InlineBar, PanelLoading } from "../../_components/skeletons";

// The one part of the detail page that does not depend on the customer, so
// loading.tsx can render it for real and the way back is clickable while the
// record is still loading.
export function BackLink() {
  return (
    <Link
      href="/admin/customers"
      className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
    >
      ← All customers
    </Link>
  );
}

// ---------------------------------------------------------------------------
// The figures row and the panels
//
// Every heading and every label on this page is fixed — only the money and the
// dates come from a query — so the shape of the record is on screen before any
// of it lands, and the figures drop into slots that are already the right size.

export const FIGURE_LABELS = ["Per clean", "Collected", "Owed", "Next clean"] as const;

export function FigureGrid({ children }: { children: React.ReactNode }) {
  return <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
}

/** The static shell. `children` is the figure and its hint. */
export function FigureTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-black/10 bg-white p-3.5">
      <p className="text-[11.5px] font-medium uppercase tracking-wider text-(--brand-forest-deep)/50">
        {label}
      </p>
      {children}
    </div>
  );
}

export function FigureValue({
  value,
  hint,
  tone = "plain",
}: {
  value: string;
  hint?: string;
  tone?: "plain" | "warn";
}) {
  return (
    <>
      <p className="mt-1 text-[1.35rem] leading-none font-semibold tabular-nums">{value}</p>
      {hint && (
        <p
          className={`mt-1 text-[12px] ${
            tone === "warn" ? "font-medium text-(--ww-amber-deep)" : "text-(--brand-forest-deep)/55"
          }`}
        >
          {hint}
        </p>
      )}
    </>
  );
}

/** Occupies exactly the two lines FigureValue will. */
export function FigureValuePlaceholder() {
  return (
    <>
      <p className="mt-1 text-[1.35rem] leading-none">
        <InlineBar className="h-[1.35rem] w-14" />
      </p>
      <p className="mt-1 text-[12px]">
        <InlineBar className="h-[12px] w-20" />
      </p>
    </>
  );
}

export function FiguresLoading() {
  return (
    <FigureGrid>
      {FIGURE_LABELS.map((label) => (
        <FigureTile key={label} label={label}>
          <FigureValuePlaceholder />
        </FigureTile>
      ))}
    </FigureGrid>
  );
}

export function MessagesLoading() {
  return <PanelLoading title="Messages" lines={4} />;
}

export function CleansLoading() {
  return <PanelLoading title="Cleans" lines={3} />;
}

export function TasksLoading() {
  return <PanelLoading title="Tasks" lines={2} />;
}

export function HistoryLoading() {
  return <PanelLoading title="History" lines={5} />;
}
