"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en-GB">
      <body className="min-h-screen bg-white text-(--brand-forest-deep) flex items-center justify-center">
        <div className="mx-auto max-w-xl px-5 py-20">
          <h1 className="text-[2rem] leading-tight font-semibold tracking-tight">
            Something went wrong.
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-(--brand-forest-deep)/75">
            Sorry, the page failed to load. Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-8 inline-flex rounded-md bg-(--brand-forest-deep) text-white px-5 py-3 text-[15px] font-medium hover:bg-black"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
