"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-container-max flex-col items-start justify-center px-4 py-16 sm:px-5">
      <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-status-dangerInk">
        Application Error
      </p>
      <h1 className="mt-2 font-display text-[30px] font-bold text-navy">
        Something went wrong while loading this page
      </h1>
      <p className="mt-2 max-w-lg text-[14px] text-ink-muted">
        Please try again. If the issue persists, contact SKYM TECH SOLUTIONS directly for technical support.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-[44px] items-center rounded-[4px] bg-orange px-4 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47]"
        >
          Try Again
        </button>
        <Link
          href="/products"
          className="inline-flex min-h-[44px] items-center rounded-[4px] border border-rule-strong bg-white px-4 text-[14px] font-medium text-navy hover:border-navy"
        >
          Browse Catalogue
        </Link>
      </div>
    </div>
  );
}
