import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-container-max flex-col items-start justify-center px-4 py-16 sm:px-5">
      <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-ink-muted">
        404 · Page Not Found
      </p>
      <h1 className="mt-2 font-display text-[32px] font-bold text-navy">
        Specification or Page Unavailable
      </h1>
      <p className="mt-3 max-w-lg text-[14px] text-ink-muted">
        The requested product family, category, or route could not be located in the SKYM TECH SOLUTIONS catalogue.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/products"
          className="inline-flex min-h-[44px] items-center rounded-[4px] bg-orange px-4 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47]"
        >
          Browse Catalogue
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-[4px] border border-rule-strong bg-white px-4 text-[14px] font-medium text-navy hover:border-navy"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
