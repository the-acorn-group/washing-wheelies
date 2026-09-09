import { FilterTab, PageHeader } from "../_components/page-header";
import { TopUpRoundButton } from "./job-controls";
import { buildHref } from "@/lib/admin-ui";
import { InlineBar } from "../_components/skeletons";
import type { JobStatus } from "@/lib/crm-types";

// Named date windows, so the common views are one click and the URL still
// says what it is showing. "Round" is the operational default: everything
// still open up to the end of this week, oldest first, which is the order you
// would actually work it in.
//
// Lives here rather than in page.tsx because loading.tsx renders the same tab
// row: they need no data, so they are real on the first frame instead of a
// row of grey pills.
export const SCOPES = {
  round: { label: "This round", status: "scheduled" as JobStatus, dir: "asc" as const },
  today: { label: "Today", status: "scheduled" as JobStatus, dir: "asc" as const },
  upcoming: { label: "Upcoming", status: "scheduled" as JobStatus, dir: "asc" as const },
  overdue: { label: "Overdue", status: "scheduled" as JobStatus, dir: "asc" as const },
  unpaid: { label: "Unpaid", status: "" as const, dir: "desc" as const },
  all: { label: "All", status: "" as const, dir: "desc" as const },
};
export type Scope = keyof typeof SCOPES;

/** `scope` defaults to the round, which is where a bare /admin/schedule lands. */
export function ScopeTabs({ scope = "round" }: { scope?: Scope }) {
  return (
    <nav className="mt-6 flex flex-wrap gap-1.5 text-[13.5px]">
      {(Object.keys(SCOPES) as Scope[]).map((key) => (
        <FilterTab
          key={key}
          // Switching scope drops any hand-picked status/sort so the
          // named view means what its label says.
          href={buildHref("/admin/schedule", {}, { scope: key === "round" ? "" : key })}
          active={scope === key}
        >
          {SCOPES[key].label}
        </FilterTab>
      ))}
    </nav>
  );
}

/** The one-line "3 due today · 8 this week · £120 owed" placeholder. */
export function SummaryPlaceholder() {
  return <InlineBar className="h-3.5 w-56" />;
}

/** `subtitle` is the streamed summary on the page and the placeholder in
    loading.tsx, so the title and the button never move between the two. */
export function ScheduleHeader({ subtitle }: { subtitle?: React.ReactNode }) {
  return (
    <PageHeader title="Schedule" subtitle={subtitle}>
      <TopUpRoundButton />
    </PageHeader>
  );
}
