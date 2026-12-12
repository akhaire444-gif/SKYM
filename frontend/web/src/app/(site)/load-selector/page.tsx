import Link from "next/link";
import type { Metadata } from "next";
import { getServerApi } from "@/lib/api";
import { VARIANT_TYPE_LABELS } from "@/lib/formatters";
import { AddVariantQuickButton } from "@/components/catalog/AddVariantQuickButton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Load Selector",
  description:
    "Select SKYM casters and wheels by required load per caster (kg) and preferred wheel diameter (mm) directly from catalogue ratings.",
};

interface LoadSelectorPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoadSelectorPage({ searchParams }: LoadSelectorPageProps) {
  const sp = await searchParams;
  const loadStr = typeof sp.loadKg === "string" ? sp.loadKg.trim() : "";
  const diaStr = typeof sp.diameterMm === "string" ? sp.diameterMm.trim() : "";

  const requiredLoadKg = loadStr ? Number(loadStr) : undefined;
  const wheelDiameterMm = diaStr ? Number(diaStr) : undefined;

  const api = await getServerApi();
  const [facets, matchesRes] = await Promise.all([
    api.get("/api/v1/public/filters"),
    api.get("/api/v1/public/load-selector", {
      query: {
        page: 1,
        pageSize: 100,
        loadKg:
          requiredLoadKg && Number.isFinite(requiredLoadKg) ? requiredLoadKg : undefined,
        diameter:
          wheelDiameterMm && Number.isFinite(wheelDiameterMm) ? wheelDiameterMm : undefined,
      },
    }),
  ]);
  const matches = matchesRes.items;

  return (
    <div className="mx-auto max-w-container-max px-4 py-8 sm:px-5">
      <div className="border-b border-rule pb-5">
        <h1 className="font-display text-[28px] font-bold text-navy">
          Caster &amp; Wheel Load Selector
        </h1>
        <p className="mt-1.5 max-w-[68ch] text-[14px] text-ink-muted">
          Enter your required load per caster (kg) and preferred wheel diameter (mm) to list matching variants directly from printed SKYM catalogue ratings.
        </p>
      </div>

      <form
        method="GET"
        action="/load-selector"
        className="mt-6 grid gap-4 rounded-[4px] border border-rule bg-navy p-5 text-white md:grid-cols-12 md:items-end"
      >
        <div className="md:col-span-4">
          <label htmlFor="selector-load" className="block text-[12px] font-semibold text-white/90">
            Required Load per Caster (kg)
          </label>
          <input
            id="selector-load"
            name="loadKg"
            type="number"
            min={1}
            max={5000}
            defaultValue={loadStr}
            placeholder="e.g. 200"
            className="mt-1.5 h-[44px] w-full rounded-[4px] border border-white/20 bg-white px-3 font-mono text-[14px] text-ink tabular-nums-lining"
          />
        </div>

        <div className="md:col-span-4">
          <label htmlFor="selector-dia" className="block text-[12px] font-semibold text-white/90">
            Preferred Wheel Diameter (mm)
          </label>
          <select
            id="selector-dia"
            name="diameterMm"
            defaultValue={diaStr}
            className="mt-1.5 h-[44px] w-full rounded-[4px] border border-white/20 bg-white px-3 font-mono text-[14px] text-ink"
          >
            <option value="">Any Diameter</option>
            {facets.diameters.map((d) => (
              <option key={d} value={String(d)}>
                {d} mm
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 md:col-span-4">
          <button
            type="submit"
            className="min-h-[44px] flex-1 rounded-[4px] bg-orange px-4 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47]"
          >
            Find Matching Variants
          </button>
          <Link
            href="/load-selector"
            className="inline-flex min-h-[44px] items-center rounded-[4px] border border-white/30 px-3.5 text-[13px] font-medium text-white hover:border-white"
          >
            Reset
          </Link>
        </div>
      </form>

      <div className="mt-6 rounded-[4px] border border-rule bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule bg-canvas-well px-4 py-3">
          <h2 className="font-display text-[16px] font-bold text-navy">
            Matching Catalogue Variants ({matches.length}
            {matches.length === 100 ? "+" : ""})
          </h2>
          <span className="font-mono text-[12px] text-ink-muted">
            Sorted by load capacity (kg) ascending · Price on request
          </span>
        </div>

        {matches.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-[14px] text-ink-muted">
              No single catalogue variant matches both load and diameter criteria. Try a broader wheel diameter or lower load filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
              <thead className="bg-navy text-white">
                <tr>
                  <th className="px-3 py-2.5 font-display text-[12px]">Model Code</th>
                  <th className="px-3 py-2.5 font-display text-[12px]">Product Family</th>
                  <th className="px-3 py-2.5 font-display text-[12px]">Series</th>
                  <th className="px-3 py-2.5 font-display text-[12px]">Type</th>
                  <th className="px-3 py-2.5 font-display text-[12px]">Wheel Dia (mm)</th>
                  <th className="px-3 py-2.5 font-display text-[12px]">Load Capacity (kg)</th>
                  <th className="px-3 py-2.5 font-display text-[12px]">Material</th>
                  <th className="px-3 py-2.5 text-right font-display text-[12px]">Action</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((v) => {
                  const code =
                    v.printedCode || (v.codeIsGenerated ? "Code on request" : v.sku);
                  return (
                    <tr key={v.id} className="border-b border-rule hover:bg-canvas">
                      <td className="px-3 py-2.5 font-mono font-semibold text-navy">{code}</td>
                      <td className="px-3 py-2.5">
                        <Link
                          href={`/products/${v.product.slug}`}
                          className="font-medium text-navy hover:underline"
                        >
                          {v.product.name}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[12px] text-ink-muted">
                        {v.product.series?.code ?? "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        {VARIANT_TYPE_LABELS[v.type] ?? v.type}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums-lining">
                        {v.wheelDiameterMm ?? "—"}
                      </td>
                      <td className="px-3 py-2.5 font-mono font-semibold text-navy tabular-nums-lining">
                        {v.loadKg ?? "On request"}
                      </td>
                      <td className="px-3 py-2.5 text-ink-muted">{v.wheelMaterial}</td>
                      <td className="px-3 py-2 text-right">
                        <AddVariantQuickButton
                          productId={v.productId}
                          productSlug={v.product.slug}
                          productName={v.product.name}
                          variantId={v.id}
                          sku={code}
                          printedCode={v.printedCode}
                          typeLabel={VARIANT_TYPE_LABELS[v.type] ?? v.type}
                          loadKg={v.loadKg}
                          wheelDiameterMm={v.wheelDiameterMm}
                          imageUrl={v.product.imageUrl}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
