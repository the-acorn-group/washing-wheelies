import { CardListSkeleton } from "../_components/skeletons";
import { InboxHeader, UnreadPlaceholder } from "./chrome";

// The heading is real; only the unread count and the conversations wait.
export default function LoadingInbox() {
  return (
    <>
      <InboxHeader>
        <UnreadPlaceholder />
      </InboxHeader>
      <CardListSkeleton rows={5} />
    </>
  );
}
