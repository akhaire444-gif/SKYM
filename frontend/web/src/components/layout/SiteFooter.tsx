import Link from "next/link";
import { COMPANY_DEFAULTS } from "@/lib/formatters";

interface SiteFooterProps {
  companyName?: string;
  subtitle?: string;
  motto?: string;
  slogan?: string;
  address?: string;
  puMobile?: string;
  castersMobile?: string;
  email?: string;
  gstin?: string;
  demoMode?: boolean;
}

export function SiteFooter({
  companyName = COMPANY_DEFAULTS.name,
  subtitle = COMPANY_DEFAULTS.subtitle,
  motto = COMPANY_DEFAULTS.motto,
  slogan = COMPANY_DEFAULTS.slogan,
  address = COMPANY_DEFAULTS.address,
  puMobile = COMPANY_DEFAULTS.puMobile,
  castersMobile = COMPANY_DEFAULTS.castersMobile,
  email,
  gstin,
  demoMode = false,
}: SiteFooterProps) {
  return (
    <footer className="border-t border-rule bg-canvas-well text-ink">
      <div className="mx-auto grid max-w-container-max gap-8 px-4 py-10 sm:px-5 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="font-display text-[17px] font-bold text-navy">{companyName}</p>
          <p className="mt-1 text-[13px] font-medium text-ink-muted">{subtitle}</p>
          <p className="mt-1 font-mono text-[12px] text-ink-muted">
            {motto} · &ldquo;{slogan}&rdquo;
          </p>
          <p className="mt-4 max-w-md text-[13px] leading-relaxed text-ink-muted">{address}</p>
          {gstin ? (
            <p className="mt-2 font-mono text-[12px] text-ink-muted">GSTIN: {gstin}</p>
          ) : null}
        </div>

        <div className="md:col-span-3">
          <p className="font-display text-[13px] font-semibold uppercase tracking-wider text-navy">
            Direct Contact
          </p>
          <dl className="mt-3 space-y-2 text-[13px]">
            <div>
              <dt className="text-ink-muted">PU Components</dt>
              <dd className="font-mono font-medium text-ink tabular-nums-lining">
                <a href={`tel:${puMobile}`} className="hover:text-orange">
                  {puMobile}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Casters &amp; Trolleys</dt>
              <dd className="font-mono font-medium text-ink tabular-nums-lining">
                <a href={`tel:${castersMobile}`} className="hover:text-orange">
                  {castersMobile}
                </a>
              </dd>
            </div>
            {email ? (
              <div>
                <dt className="text-ink-muted">Email</dt>
                <dd className="font-mono font-medium text-ink">
                  <a href={`mailto:${email}`} className="hover:text-orange">
                    {email}
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="md:col-span-4">
          <p className="font-display text-[13px] font-semibold uppercase tracking-wider text-navy">
            Catalogue &amp; Enquiries
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
            <li>
              <Link href="/products" className="text-ink-muted hover:text-navy">
                All Products
              </Link>
            </li>
            <li>
              <Link href="/load-selector" className="text-ink-muted hover:text-navy">
                Load Selector
              </Link>
            </li>
            <li>
              <Link href="/custom-development" className="text-ink-muted hover:text-navy">
                Custom PU Enquiry
              </Link>
            </li>
            <li>
              <Link href="/quote" className="text-ink-muted hover:text-navy">
                Request Quote
              </Link>
            </li>
            <li>
              <Link href="/about" className="text-ink-muted hover:text-navy">
                About SKYM
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-ink-muted hover:text-navy">
                Contact &amp; Map
              </Link>
            </li>
            <li>
              <Link href="/my-enquiries" className="text-ink-muted hover:text-navy">
                My account
              </Link>
            </li>
            <li>
              <Link href="/login" className="text-ink-muted hover:text-navy">
                Sign in
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-rule bg-canvas px-4 py-3 text-[12px] text-ink-muted sm:px-5">
        <div className="mx-auto flex max-w-container-max flex-wrap items-center justify-between gap-2">
          <span>{companyName} — Bhosari, Pune</span>
          <div className="flex flex-wrap items-center gap-3">
            {demoMode ? (
              <span className="rounded-[2px] border border-rule-strong bg-white px-2 py-0.5 font-mono text-[11px] text-navy">
                Demo mode active for local testing only.
              </span>
            ) : null}
            <span>All specifications per product catalogue · Price on request</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
