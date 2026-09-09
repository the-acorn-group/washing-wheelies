import { TAG_COLOR_CLASSES } from "@/lib/admin-ui";
import type { Tag } from "@/lib/crm-types";

/** A tag rendered inline on a customer row or their detail page. */
export function TagChip({ tag, children }: { tag: Tag; children?: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset ${TAG_COLOR_CLASSES[tag.color]}`}
    >
      {tag.name}
      {children}
    </span>
  );
}
