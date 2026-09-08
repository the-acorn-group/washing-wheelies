import Link from "next/link";
import { SubmitButton } from "@/app/_components/submit-button";

// The booking state lives in the visitor's draft, so "back" is just the
// previous step's plain URL.
export function ContinueRow({ backHref = "/book/bins" }: { backHref?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 md:pt-4 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-5 max-md:mt-6 max-md:border-t max-md:border-black/10 max-md:bg-white/95 max-md:px-5 max-md:py-3 max-md:backdrop-blur">
      <Link
        href={backHref}
        className="text-[14px] text-(--brand-forest-deep)/65 hover:text-(--brand-forest-deep)"
      >
        ← Back
      </Link>
      <SubmitButton pendingLabel="Saving…">
        Continue <span aria-hidden>→</span>
      </SubmitButton>
    </div>
  );
}
