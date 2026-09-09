import { Suspense } from "react";
import { requireAdminSession } from "@/lib/auth";
import { listTags, tagsConfigured } from "@/lib/tags";
import { NotConfigured } from "../_components/page-header";
import { EmptyNote, Panel } from "../_components/data-table";
import { PanelLoading } from "../_components/skeletons";
import { TagRow } from "../customers/tag-controls";
import { NewTag, TagsHeader } from "./chrome";

export const dynamic = "force-dynamic";

// Segmentation lives here rather than in a settings page, because a tag list
// is really a view of the customer base: each row says how many people carry
// it, and renaming one relabels all of them at once.
//
// The header and the create form need no data, so they render immediately and
// only the list streams. The session is verified inside that boundary, before
// any tag is read.

export default async function AdminTags() {
  const configured = tagsConfigured();

  return (
    <>
      <TagsHeader />

      {!configured ? (
        <NotConfigured>
          Tags are stored in Postgres, so set{" "}
          <code className="font-mono text-[13px]">DATABASE_URL</code> in Vercel and redeploy.
        </NotConfigured>
      ) : (
        <div className="mt-5 max-w-3xl space-y-5">
          <NewTag />

          <Suspense fallback={<PanelLoading title="All tags" lines={4} />}>
            <TagList />
          </Suspense>
        </div>
      )}
    </>
  );
}

async function TagList() {
  await requireAdminSession();
  const tags = await listTags();

  return (
    <Panel title="All tags">
      {tags.length === 0 ? (
        <EmptyNote>
          No tags yet. Create one above, or add one straight from a customer&rsquo;s page.
        </EmptyNote>
      ) : (
        <ul className="mt-2">
          {tags.map((tag) => (
            <TagRow key={tag.id} tag={tag} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
