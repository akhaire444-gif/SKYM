import type { Metadata } from "next";
import { MapPin, Phone, ExternalLink } from "lucide-react";
import { COMPANY_DEFAULTS } from "@/lib/formatters";
import { getServerApi } from "@/lib/api";
import { EnquiryForm } from "@/components/quote/EnquiryForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Contact SKYM TECH SOLUTIONS in Bhosari, Pune for PU components (7083999044) and casters & trolleys (9226728199).",
};

export default async function ContactPage() {
  const api = await getServerApi();
  const meta = await api.get("/api/v1/public/meta").catch(() => null);
  const settings = meta?.company;
  const companyName = settings?.companyName || COMPANY_DEFAULTS.name;
  const address = settings?.address || COMPANY_DEFAULTS.address;
  const puMobile = settings?.puMobile || COMPANY_DEFAULTS.puMobile;
  const castersMobile = settings?.castersMobile || COMPANY_DEFAULTS.castersMobile;
  const email = settings?.email;

  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${companyName}, ${address}`
  )}`;

  return (
    <div className="mx-auto max-w-container-max px-4 py-8 sm:px-5">
      <div className="border-b border-rule pb-5">
        <h1 className="font-display text-[28px] font-bold text-navy">
          Contact {companyName}
        </h1>
        <p className="mt-1 text-[14px] text-ink-muted">
          {COMPANY_DEFAULTS.subtitle} · {COMPANY_DEFAULTS.motto}
        </p>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-[4px] border border-rule bg-white p-5">
            <h2 className="font-display text-[17px] font-bold text-navy">Works &amp; Office Address</h2>
            <div className="mt-3 flex items-start gap-2.5 text-[14px] text-ink">
              <MapPin className="mt-1 h-4 w-4 shrink-0 text-orange" strokeWidth={1.75} />
              <p className="leading-relaxed">{address}</p>
            </div>
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-rule-strong bg-canvas px-4 text-[13px] font-semibold text-navy hover:border-navy"
            >
              <span>Open Location on Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
            </a>
          </div>

          <div className="rounded-[4px] border border-rule bg-white p-5">
            <h2 className="font-display text-[17px] font-bold text-navy">Direct Mobile Numbers</h2>
            <dl className="mt-4 space-y-4">
              <div className="rounded-[4px] border border-rule bg-canvas p-3.5">
                <dt className="text-[12px] font-semibold text-ink-muted">
                  Industrial Polyurethane Components (Custom Rollers, Bushes, Mounts, Pads, Couplings)
                </dt>
                <dd className="mt-1">
                  <a
                    href={`tel:${puMobile}`}
                    className="inline-flex items-center gap-2 font-mono text-[18px] font-bold text-navy hover:text-orange"
                  >
                    <Phone className="h-4 w-4 text-orange" />
                    {puMobile}
                  </a>
                </dd>
              </div>
              <div className="rounded-[4px] border border-rule bg-canvas p-3.5">
                <dt className="text-[12px] font-semibold text-ink-muted">
                  Casters, Wheels &amp; Trolleys (FY, ML, LY, GD, ZIGMA Series)
                </dt>
                <dd className="mt-1">
                  <a
                    href={`tel:${castersMobile}`}
                    className="inline-flex items-center gap-2 font-mono text-[18px] font-bold text-navy hover:text-orange"
                  >
                    <Phone className="h-4 w-4 text-orange" />
                    {castersMobile}
                  </a>
                </dd>
              </div>
              {email ? (
                <div className="rounded-[4px] border border-rule bg-canvas p-3.5">
                  <dt className="text-[12px] font-semibold text-ink-muted">Email</dt>
                  <dd className="mt-1 font-mono text-[14px] font-semibold text-navy">
                    <a href={`mailto:${email}`} className="hover:text-orange">
                      {email}
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        <div className="lg:col-span-7">
          <EnquiryForm defaultType="GENERAL" />
        </div>
      </div>
    </div>
  );
}
