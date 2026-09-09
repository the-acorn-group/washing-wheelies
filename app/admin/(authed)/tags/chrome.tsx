import { PageHeader } from "../_components/page-header";
import { NewTagForm } from "../customers/tag-controls";

// Header and create-form, shared with loading.tsx: neither reads anything, so
// both are real on the first frame and only the tag list is a placeholder.
export function TagsHeader() {
  return (
    <PageHeader
      title="Tags"
      subtitle="Label customers however you like, then filter the list by a tag."
    />
  );
}

export function NewTag() {
  return <NewTagForm />;
}
