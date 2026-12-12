import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { COMPANY_DEFAULTS } from "@/lib/formatters";
import { getServerApi } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About SKYM TECH SOLUTIONS",
  description:
    "SKYM TECH SOLUTIONS — Engineering, Trading & Consultancy for industrial polyurethane components, casters, wheels, and trolleys in Bhosari, Pune.",
};

export default async function AboutPage() {
  const api = await getServerApi();
  const meta = await api.get("/api/v1/public/meta").catch(() => null);
  const settings = meta?.company;
  const companyName = settings?.companyName || COMPANY_DEFAULTS.name;
  const address = settings?.address || COMPANY_DEFAULTS.address;
  const puMobile = settings?.puMobile || COMPANY_DEFAULTS.puMobile;
  const castersMobile = settings?.castersMobile || COMPANY_DEFAULTS.castersMobile;

  return (
    <div className="mx-auto max-w-container-max px-4 py-10 sm:px-5">
      <div className="grid gap-8 rounded-[4px] border border-rule bg-white p-6 md:grid-cols-12 md:p-8">
        <div className="md:col-span-8">
          <p className="font-mono text-[12px] font-semibold uppercase tracking-wider text-orange">
            {COMPANY_DEFAULTS.motto}
          </p>
          <h1 className="mt-2 font-display text-[30px] font-bold text-navy">
            {companyName}
          </h1>
          <p className="mt-1 text-[15px] font-medium text-ink">
            {COMPANY_DEFAULTS.subtitle} · &ldquo;{COMPANY_DEFAULTS.slogan}&rdquo;
          </p>

          <div className="mt-6 space-y-4 max-w-[68ch] text-[14px] leading-relaxed text-ink-muted">
            <p>
              SKYM TECH SOLUTIONS operates from Bhosari, Pune across two core industrial lines:
            </p>
            <ul className="list-disc space-y-2 pl-5 text-ink">
              <li>
                <strong>Industrial Polyurethane Components:</strong> Custom-made PU rollers, press &amp; suspension bushes, PU motor mounts, PU shock / anti-vibration pads, and PU flexible couplings / spiders quoted against customer drawings, physical samples, or application parameters.
              </li>
              <li>
                <strong>Industrial Casters, Wheels &amp; Trolleys:</strong> FY, ML, LY, GD, and ZIGMA series casters—spanning light-duty furniture, hospital, scaffolding, leveling, medium-duty, forged, spring-loaded, and extra-heavy-duty casters up to 1,600 kg per caster, plus replacement wheels, platform hand trucks, transfer balls, and poultry rope pulleys.
              </li>
            </ul>
            <p>
              Support covers custom dimensions, custom Shore A hardness, metal inserts, and drawing or sample-based development.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/products"
              className="inline-flex min-h-[44px] items-center rounded-[4px] bg-orange px-5 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47]"
            >
              Browse Catalogue
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-[44px] items-center rounded-[4px] border border-rule-strong bg-white px-5 text-[14px] font-medium text-navy hover:border-navy"
            >
              Contact Details
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-[4px] border border-rule bg-canvas p-5 md:col-span-4">
          <div className="relative mx-auto h-36 w-full max-w-[220px]">
            <Image
              src={settings?.logoUrl || "/brand/skym-logo.webp"}
              alt={`${companyName} logo`}
              fill
              sizes="220px"
              className="object-contain"
            />
          </div>
          <dl className="mt-6 space-y-3 border-t border-rule pt-4 text-[13px]">
            <div>
              <dt className="font-semibold text-navy">Address</dt>
              <dd className="mt-0.5 text-ink-muted">{address}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">PU Components Mobile</dt>
              <dd className="font-mono text-ink">{puMobile}</dd>
            </div>
            <div>
              <dt className="font-semibold text-navy">Casters &amp; Trolleys Mobile</dt>
              <dd className="font-mono text-ink">{castersMobile}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
