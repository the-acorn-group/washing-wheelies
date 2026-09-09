import { formatMonth, money } from "@/lib/admin-ui";
import { EmptyNote } from "./data-table";

// Completed cleans by month. One measure, one series, so it gets one hue (the
// brand green) and no legend — the panel title names it. Bars are sized in
// percentages of the tallest month, which keeps the whole thing static HTML
// with no client JS and no measuring.
//
// Labels are selective by design: the latest month and the best month carry
// their value, the rest expose theirs on hover via the native title, because a
// number over every bar is noise at this size.

export function RevenueBars({ data }: { data: { month: string; jobs: number; value: number }[] }) {
  if (data.length === 0) {
    return (
      <EmptyNote>
        Nothing completed yet. Mark cleans done on the schedule and they will show up here.
      </EmptyNote>
    );
  }

  const peak = Math.max(...data.map((d) => d.value), 1);
  const latest = data[data.length - 1];
  const best = data.reduce((a, b) => (b.value > a.value ? b : a));

  return (
    <figure className="mt-4">
      <div className="flex h-40 items-end gap-2">
        {data.map((point) => {
          const labelled = point.month === latest.month || point.month === best.month;
          return (
            <div key={point.month} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span
                className={`text-[11.5px] tabular-nums ${
                  labelled ? "text-(--brand-forest-deep)/70" : "text-transparent"
                }`}
              >
                {money(point.value)}
              </span>
              <div
                title={`${formatMonth(point.month)}: ${money(point.value)} from ${point.jobs} clean${point.jobs === 1 ? "" : "s"}`}
                // Anchored to the baseline with rounded top corners; a floor of
                // 2px keeps a zero month visible as a zero rather than absent.
                className="w-full rounded-t-[4px] bg-(--brand-forest)"
                style={{ height: `max(2px, ${Math.round((point.value / peak) * 100)}%)` }}
              />
            </div>
          );
        })}
      </div>
      {/* Recessive baseline: the axis is context, not data. */}
      <div className="border-t border-black/10" />
      <div className="mt-1.5 flex gap-2">
        {data.map((point) => (
          <span
            key={point.month}
            className="min-w-0 flex-1 truncate text-center text-[11px] text-(--brand-forest-deep)/50"
          >
            {formatMonth(point.month).replace("", " ")}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">
        Completed cleans by month:{""}
        {data
          .map(
            (point) =>
              `${formatMonth(point.month)}, ${money(point.value)} from ${point.jobs} cleans`,
          )
          .join(";")}
        .
      </figcaption>
    </figure>
  );
}
