import { FilterTab, PageHeader } from "../_components/page-header";
import { buildHref } from "@/lib/admin-ui";
import { AddTaskForm } from "./task-controls";

// The static half of the page, shared with loading.tsx so a navigation lands
// on the real title, the real add-task form and the real tabs instead of a
// screenful of grey. None of it needs a query, so none of it needs to wait.

export const STATES = {
  open: "Open",
  overdue: "Due now",
  done: "Done",
  "": "All",
} as const;
export type StateKey = keyof typeof STATES;

export function TasksHeader() {
  return (
    <PageHeader title="Tasks" subtitle="Anything that needs chasing, with or without a customer." />
  );
}

/** The add-task form is the first thing you want here and needs no data. */
export function AddTask() {
  return (
    <div className="mt-5">
      <AddTaskForm />
    </div>
  );
}

/** `view` defaults to open, which is where a bare /admin/tasks lands. */
export function StateTabs({ view = "open" }: { view?: StateKey }) {
  return (
    <nav className="mt-6 flex flex-wrap gap-1.5 text-[13.5px]">
      {(Object.keys(STATES) as StateKey[]).map((key) => (
        <FilterTab
          key={key || "all"}
          href={buildHref("/admin/tasks", {}, { view: key === "open" ? "" : key })}
          active={view === key}
        >
          {STATES[key]}
        </FilterTab>
      ))}
    </nav>
  );
}
