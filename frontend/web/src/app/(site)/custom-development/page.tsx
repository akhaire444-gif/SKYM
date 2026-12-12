import type { Metadata } from "next";
import Link from "next/link";
import { COMPANY_DEFAULTS, CUSTOM_ENQUIRY_FIELDS } from "@/lib/formatters";
import { EnquiryForm } from "@/components/quote/EnquiryForm";

export const metadata: Metadata = {
  title: "Custom Polyurethane Development & Enquiry",
  description:
    "Quote custom-made polyurethane rollers, bushes, motor mounts, shock pads, and flexible couplings against drawing, physical sample, or application details.",
};

export default function CustomDevelopmentPage() {
  return (
    <div className="mx-auto max-w-container-max px-4 py-8 sm:px-5">
      <div className="border-b border-rule pb-5">
        <h1 className="font-display text-[28px] font-bold text-navy">
          Custom Development &amp; Enquiry
        </h1>
        <p className="mt-1 font-mono text-[12px] text-ink-muted">
          Industrial Polyurethane Components · Catalogue pp. 2–7
        </p>
        <p className="mt-1.5 max-w-[70ch] text-[14px] text-ink-muted">
          SKYM TECH SOLUTIONS can quote PU components against a customer drawing, physical sample, or application details.
        </p>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-[4px] border border-rule bg-white">
            <div className="border-b border-rule bg-navy px-4 py-3 text-white">
              <h2 className="font-display text-[16px] font-semibold">
                Preferred Customer Input Checklist (Catalogue p. 7)
              </h2>
            </div>
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-rule bg-canvas-well">
                  <th className="px-4 py-2.5 font-display text-[12px] font-semibold text-navy">
                    Customer input
                  </th>
                  <th className="px-4 py-2.5 font-display text-[12px] font-semibold text-navy">
                    Preferred information
                  </th>
                </tr>
              </thead>
              <tbody>
                {CUSTOM_ENQUIRY_FIELDS.map((row) => (
                  <tr key={row.key} className="border-b border-rule">
                    <td className="px-4 py-2.5 font-medium text-navy">{row.label}</td>
                    <td className="px-4 py-2.5 text-ink-muted">{row.guidance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-[4px] border border-navy/20 bg-[#E8F0FE]/60 p-4 text-[13px] text-navy">
            <strong>Production Note:</strong> {COMPANY_DEFAULTS.puDisclaimer}
          </div>

          <div className="rounded-[4px] border border-rule bg-white p-5">
            <h2 className="font-display text-[16px] font-bold text-navy">
              PU Components Covered
            </h2>
            <ul className="mt-3 grid gap-2 text-[13px] sm:grid-cols-2">
              <li>
                <Link href="/products/pu-rollers" className="text-navy hover:underline">
                  01 · PU Rollers
                </Link>
              </li>
              <li>
                <Link
                  href="/products/pu-bushes-press-suspension"
                  className="text-navy hover:underline"
                >
                  02 · PU Bushes – Press &amp; Suspension
                </Link>
              </li>
              <li>
                <Link href="/products/pu-motor-mounts" className="text-navy hover:underline">
                  03 · PU Motor Mounts
                </Link>
              </li>
              <li>
                <Link
                  href="/products/pu-shock-anti-vibration-pads"
                  className="text-navy hover:underline"
                >
                  04 · PU Shock / Anti-Vibration Pads
                </Link>
              </li>
              <li>
                <Link
                  href="/products/pu-flexible-couplings-spiders"
                  className="text-navy hover:underline"
                >
                  05 · PU Flexible Couplings / Spiders
                </Link>
              </li>
            </ul>
            <p className="mt-4 font-mono text-[13px] text-navy">
              PU Components Mobile:{" "}
              <a href={`tel:${COMPANY_DEFAULTS.puMobile}`} className="font-semibold underline">
                {COMPANY_DEFAULTS.puMobile}
              </a>
            </p>
          </div>
        </div>

        <div className="lg:col-span-6">
          <EnquiryForm defaultType="CUSTOM_DEVELOPMENT" showCustomPuFields />
        </div>
      </div>
    </div>
  );
}
