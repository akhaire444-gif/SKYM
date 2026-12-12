import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Compass, Wrench, Handshake, Phone, MapPin } from "lucide-react";
import { getServerApi } from "@/lib/api";
import { COMPANY_DEFAULTS } from "@/lib/formatters";
import { WarrantyBadge, PriceOnRequestBadge } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const api = await getServerApi();
  const [catRes, meta, featuredRes] = await Promise.all([
    api.get("/api/v1/public/categories"),
    api.get("/api/v1/public/meta"),
    api
      .get("/api/v1/public/products/{slug}", {
        params: { slug: "ly-cast-iron-pu-ehd-caster" },
      })
      .catch(() => null),
  ]);

  const categories = catRes.items;
  const settings = meta.company;
  const featuredProduct = featuredRes?.product ?? null;
  const totalVariants = meta.publishedVariantCount;
  const totalFamilies = categories.reduce((sum, c) => sum + (c.productCount ?? 0), 0);

  const featuredLoads = (featuredProduct?.variants ?? [])
    .map((v) => v.loadKg)
    .filter((x): x is number => typeof x === "number" && x > 0);
  const featuredMinLoad = featuredLoads.length ? Math.min(...featuredLoads) : null;
  const featuredMaxLoad = featuredLoads.length ? Math.max(...featuredLoads) : null;

  const puMobile = settings?.puMobile || COMPANY_DEFAULTS.puMobile;
  const castersMobile = settings?.castersMobile || COMPANY_DEFAULTS.castersMobile;
  const address = settings?.address || COMPANY_DEFAULTS.address;

  return (
    <div>
      {/* Asymmetric Navy Hero */}
      <section className="border-b border-navy-800 bg-navy text-white">
        <div className="mx-auto grid max-w-container-max gap-8 px-4 py-12 sm:px-5 lg:grid-cols-12 lg:items-center lg:py-16">
          <div className="lg:col-span-7 min-w-0">
            <h1 className="font-display text-[32px] font-bold leading-[1.12] tracking-[-0.02em] text-white sm:text-[42px]">
              &ldquo;{COMPANY_DEFAULTS.slogan}&rdquo; — Industrial Casters, Wheels, Trolleys &amp; PU Components.
            </h1>
            <p className="mt-3 font-mono text-[12px] font-medium tracking-[0.08em] text-white/80">
              {COMPANY_DEFAULTS.motto.toUpperCase()}
            </p>
            <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-white/85">
              {COMPANY_DEFAULTS.name} supplies {totalFamilies} product families ({totalVariants} catalogue configurations) across FY, ML, LY, GD, and ZIGMA series alongside custom-manufactured polyurethane components quoted to customer drawings and samples.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-[4px] bg-orange px-5 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47] active:bg-[#E05E22]"
              >
                <span>Browse Catalogue</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
              <Link
                href="/load-selector"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-[4px] border border-white/30 bg-navy-800/60 px-5 text-[14px] font-medium text-white hover:border-white hover:bg-navy-800"
              >
                Load Selector
              </Link>
              <Link
                href="/custom-development"
                className="inline-flex min-h-[48px] items-center rounded-[4px] border border-white/20 px-4 text-[14px] font-medium text-white/90 hover:border-white/50 hover:text-white"
              >
                Custom PU Enquiry
              </Link>
            </div>
          </div>

          {/* Right: Single real product from DB with computed load rating */}
          {featuredProduct ? (
            <div className="lg:col-span-5">
              <div className="rounded-[4px] border border-white/20 bg-white text-ink">
                <div className="flex items-center justify-between border-b border-rule bg-canvas-well px-4 py-2.5">
                  <span className="font-mono text-[11px] font-semibold text-navy">
                    CATALOGUE P. {featuredProduct.sourcePage} · {featuredProduct.series?.code ?? "LY"} SERIES
                  </span>
                  <PriceOnRequestBadge />
                </div>

                <div className="relative aspect-[4/3] w-full border-b border-rule bg-white">
                  {featuredProduct.images[0] ? (
                    <Image
                      src={featuredProduct.images[0].url}
                      alt={featuredProduct.images[0].alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="object-contain p-5"
                      priority
                    />
                  ) : null}
                </div>

                <div className="p-4">
                  <h2 className="font-display text-[17px] font-bold text-navy">
                    {featuredProduct.name}
                  </h2>

                  {featuredProduct.warrantyBadge ? (
                    <div className="mt-2">
                      <WarrantyBadge />
                    </div>
                  ) : null}

                  <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-rule pt-3 text-[12px]">
                    <div>
                      <dt className="text-ink-muted">Catalogue Load Range</dt>
                      <dd className="font-mono text-[14px] font-semibold text-navy tabular-nums-lining">
                        {featuredMinLoad !== null && featuredMaxLoad !== null
                          ? `${featuredMinLoad}–${featuredMaxLoad} kg`
                          : "See specs"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Variants Listed</dt>
                      <dd className="font-mono text-[14px] font-semibold text-navy tabular-nums-lining">
                        {featuredProduct.variants.length} models
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex gap-2.5">
                    <Link
                      href={`/products/${featuredProduct.slug}`}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[4px] bg-orange px-4 text-[13px] font-semibold text-navy-950 hover:bg-[#F37D47]"
                    >
                      Inspect Full Spec Table
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* 3 Pillars: Engineering • Trading • Consultancy */}
      <section className="border-b border-rule bg-white">
        <div className="mx-auto max-w-container-max px-4 py-12 sm:px-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
            <div>
              <h2 className="font-display text-[24px] font-bold text-navy">
                {COMPANY_DEFAULTS.subtitle}
              </h2>
              <p className="mt-1 text-[14px] text-ink-muted">
                Industrial polyurethane components, casters, wheels, and trolleys from Bhosari, Pune.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            <div className="rounded-[4px] border border-rule bg-canvas p-5">
              <Wrench className="h-5 w-5 text-navy" strokeWidth={1.75} />
              <h3 className="mt-3 font-display text-[17px] font-bold text-navy">Engineering</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
                Custom dimensions, custom Shore A hardness, metal inserts, and drawing or sample-based development for industrial polyurethane rollers, bushes, motor mounts, shock pads, and flexible couplings.
              </p>
            </div>
            <div className="rounded-[4px] border border-rule bg-canvas p-5">
              <Handshake className="h-5 w-5 text-navy" strokeWidth={1.75} />
              <h3 className="mt-3 font-display text-[17px] font-bold text-navy">Trading</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
                Complete caster, wheel, and platform trolley portfolio across FY, ML, LY, GD, and ZIGMA series—covering light furniture, hospital, scaffolding, leveling, and extra-heavy-duty industrial lines.
              </p>
            </div>
            <div className="rounded-[4px] border border-rule bg-canvas p-5">
              <Compass className="h-5 w-5 text-navy" strokeWidth={1.75} />
              <h3 className="mt-3 font-display text-[17px] font-bold text-navy">Consultancy</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
                Application-specific selection across load, speed, temperature, oil/chemical exposure, and mounting geometry before production or supply.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 10-Category Industrial Index */}
      <section className="mx-auto max-w-container-max px-4 py-12 sm:px-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[26px] font-bold text-navy">
              Product Categories
            </h2>
            <p className="mt-1 text-[14px] text-ink-muted">
              Browse all {totalFamilies} families by equipment type or filter by series (FY, ML, LY, GD, ZIGMA).
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[4px] border border-rule-strong bg-white px-4 text-[13px] font-semibold text-navy hover:border-navy"
          >
            <span>View Full Catalogue</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="group flex flex-col justify-between rounded-[4px] border border-rule bg-white p-4 transition-colors hover:border-navy"
            >
              <div>
                <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted">
                  <span>{String(cat.order).padStart(2, "0")}</span>
                  <span>
                    {cat.productCount ?? 0}{" "}
                    {(cat.productCount ?? 0) === 1 ? "family" : "families"}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-[15px] font-semibold text-navy group-hover:underline underline-offset-4">
                  {cat.name}
                </h3>
                <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-ink-muted">
                  {cat.description}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold text-navy">
                Explore <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Custom PU Development CTA */}
      <section className="mx-auto max-w-container-max px-4 pb-12 sm:px-5">
        <div className="grid gap-6 rounded-[4px] border border-rule bg-white p-6 md:grid-cols-12 md:items-center md:p-8">
          <div className="md:col-span-8 min-w-0">
            <h2 className="font-display text-[24px] font-bold text-navy">
              Custom Development &amp; Enquiry (Drawing / Sample Based)
            </h2>
            <p className="mt-1 font-mono text-[12px] font-medium text-ink-muted">
              Industrial Polyurethane Components · Catalogue pp. 2–7
            </p>
            <p className="mt-2 max-w-[68ch] text-[14px] text-ink-muted">
              SKYM TECH SOLUTIONS can quote PU components against a customer drawing, physical sample, or application details—including OD × ID × length, Shore A hardness, operating load, speed, temperature, and quality documentation.
            </p>
            <p className="mt-3 text-[12px] text-ink-muted">
              Note: {COMPANY_DEFAULTS.puDisclaimer}
            </p>
          </div>
          <div className="flex flex-col gap-2.5 md:col-span-4 md:items-end">
            <Link
              href="/custom-development"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] bg-orange px-5 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47] md:w-auto"
            >
              Open Custom PU Enquiry Form
            </Link>
            <a
              href={`tel:${puMobile}`}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[4px] border border-rule-strong bg-canvas px-4 font-mono text-[13px] font-medium text-navy hover:border-navy md:w-auto"
            >
              <Phone className="h-4 w-4 text-orange" strokeWidth={1.75} />
              PU Desk: {puMobile}
            </a>
          </div>
        </div>
      </section>

      {/* Contact Strip */}
      <section className="border-t border-rule bg-navy text-white">
        <div className="mx-auto flex max-w-container-max flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-5">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange" strokeWidth={1.75} />
            <p className="text-[13px] text-white/90">{address}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[13px] tabular-nums-lining">
            <a href={`tel:${puMobile}`} className="hover:text-orange">
              PU Components: {puMobile}
            </a>
            <a href={`tel:${castersMobile}`} className="hover:text-orange">
              Casters &amp; Trolleys: {castersMobile}
            </a>
            <Link
              href="/contact"
              className="rounded-[4px] border border-white/30 px-3 py-1.5 font-sans text-[12px] font-semibold text-white hover:border-white"
            >
              Contact &amp; Directions
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
