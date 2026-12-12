import Link from "next/link";
import type { Metadata } from "next";
import { getServerApi } from "@/lib/api";
import { COMPANY_DEFAULTS } from "@/lib/formatters";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Forgot Password",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage() {
  const api = await getServerApi();
  const meta = await api.get("/api/v1/public/meta").catch(() => null);
  const puMobile = meta?.company.puMobile || COMPANY_DEFAULTS.puMobile;
  const castersMobile = meta?.company.castersMobile || COMPANY_DEFAULTS.castersMobile;

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-5">
      <div className="rounded-[4px] border border-rule bg-paper-surface p-6">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
          Account Assistance
        </p>
        <h1 className="mt-1 font-display text-[26px] font-bold uppercase text-navy">
          Password Reset Assistance
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-ink">
          Automated password-reset emails are not enabled on this portal. To reset your customer
          account password, please call SKYM TECH SOLUTIONS from your registered phone number:
        </p>
        <div className="mt-4 space-y-2 border-y border-rule py-3 font-mono text-[13px] text-navy">
          <p>
            Casters &amp; Trolleys:{" "}
            <a href={`tel:${castersMobile}`} className="font-semibold hover:underline">
              {castersMobile}
            </a>
          </p>
          <p>
            PU Components:{" "}
            <a href={`tel:${puMobile}`} className="font-semibold hover:underline">
              {puMobile}
            </a>
          </p>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/login?as=customer"
            className="inline-flex min-h-[44px] items-center rounded-[4px] bg-navy px-4 text-[13px] font-semibold text-white hover:bg-navy-800"
          >
            Back to Sign In
          </Link>
          <Link
            href="/contact"
            className="inline-flex min-h-[44px] items-center rounded-[4px] border border-rule-strong bg-white px-4 text-[13px] font-medium text-ink hover:border-navy"
          >
            Contact Form
          </Link>
        </div>
      </div>
    </div>
  );
}
