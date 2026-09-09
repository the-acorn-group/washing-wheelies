"use client";

import { useFormStatus } from "react-dom";

type Props = {
  /** Label shown when the form is idle. */
  children: React.ReactNode;
  /** Label shown while the server action is pending. Defaults to "Sending…". */
  pendingLabel?: string;
  className?: string;
  /** Native tooltip, for icon-sized buttons whose label is not self-evident. */
  title?: string;
};

export function SubmitButton({
  children,
  pendingLabel = "Sending…",
  title,
  className = "rounded-md bg-(--brand-forest-deep) text-white px-6 py-3 text-[15px] font-medium hover:bg-black disabled:opacity-60 disabled:cursor-not-allowed transition-opacity",
}: Props) {
  const { pending } = useFormStatus();

  return (
    <button type="submit" disabled={pending} aria-busy={pending} title={title} className={className}>
      {pending ? (
        <span className="inline-flex items-center gap-2">
          <Spinner />
          {pendingLabel}
        </span>
      ) : (
        children
      )}
    </button>
  );
}

function Spinner() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      aria-hidden
      className="animate-spin"
    >
      <circle
        cx="7"
        cy="7"
        r="5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.3"
      />
      <path
        d="M12.5 7a5.5 5.5 0 0 0-5.5-5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
