import { PanelLoading } from "../_components/skeletons";
import { NewTag, TagsHeader } from "./chrome";

// Only the tag list is unknown; the header and the create form are the real
// ones, so a navigation here lands on a usable page rather than a grey one.
export default function LoadingTags() {
  return (
    <>
      <TagsHeader />
      <div className="mt-5 max-w-3xl space-y-5">
        <NewTag />
        <PanelLoading title="All tags" lines={4} />
      </div>
    </>
  );
}
