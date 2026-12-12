import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { WarrantyBadge, PriceOnRequestBadge } from "@/components/ui/primitives";
import { VARIANT_TYPE_LABELS } from "@/lib/formatters";

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  section: string;
  sourcePage: number;
  warrantyBadge: boolean;
  seriesTags: unknown;
  series: { code: string; name: string } | null;
  category: { slug: string; name: string };
  images: Array<{ url: string; alt: string; isPlaceholder?: boolean }>;
  variants: Array<{
    loadKg: number | null;
    wheelDiameterMm: number | null;
    type: string;
    printedCode: string | null;
    sku: string;
  }>;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const primaryImage = product.images[0];
  const loads = product.variants
    .map((v) => v.loadKg)
    .filter((x): x is number => typeof x === "number" && x > 0);
  const diameters = product.variants
    .map((v) => v.wheelDiameterMm)
    .filter((x): x is number => typeof x === "number" && x > 0);
  const types = Array.from(
    new Set(product.variants.map((v) => VARIANT_TYPE_LABELS[v.type] ?? v.type))
  );

  const minLoad = loads.length ? Math.min(...loads) : null;
  const maxLoad = loads.length ? Math.max(...loads) : null;
  const minDia = diameters.length ? Math.min(...diameters) : null;
  const maxDia = diameters.length ? Math.max(...diameters) : null;

  const seriesLabel = (() => {
    const tags = Array.isArray(product.seriesTags) ? (product.seriesTags as string[]) : [];
    if (tags.length > 0) return tags.join(" | ");
    return product.series?.code ?? (product.section === "PU_COMPONENTS" ? "CUSTOM PU" : "STANDARD");
  })();

  return (
    <article className="flex flex-col border border-rule bg-white rounded-[4px] transition-colors hover:border-navy/50">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden border-b border-rule bg-white"
      >
        {primaryImage ? (
          <Image
            src={primaryImage.url}
            alt={primaryImage.alt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-contain p-3"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-canvas-well text-[12px] text-ink-muted">
            Photo to be supplied
          </div>
        )}
        <span className="absolute left-2.5 top-2.5 rounded-[2px] border border-rule bg-canvas px-2 py-0.5 font-mono text-[11px] font-semibold text-navy">
          {seriesLabel}
        </span>
        {primaryImage?.isPlaceholder ? (
          <span className="absolute bottom-2 right-2 rounded-[2px] border border-rule bg-canvas-well px-2 py-0.5 text-[11px] text-ink-muted">
            Photo to be supplied
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-1.5 mb-2">
          <span className="text-[11px] font-medium text-ink-muted">{product.category.name}</span>
          <span className="text-[11px] text-rule-strong">·</span>
          <span className="font-mono text-[11px] text-ink-muted">p.{product.sourcePage}</span>
        </div>

        <h2 className="font-display text-[15px] font-semibold leading-snug text-navy">
          <Link href={`/products/${product.slug}`} className="hover:underline underline-offset-4">
            {product.name}
          </Link>
        </h2>

        {product.warrantyBadge ? (
          <div className="mt-2">
            <WarrantyBadge />
          </div>
        ) : null}

        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-rule pt-3 text-[12px]">
          <div>
            <dt className="text-ink-muted">Load Rating</dt>
            <dd className="font-mono font-medium text-ink tabular-nums-lining">
              {minLoad !== null && maxLoad !== null
                ? minLoad === maxLoad
                  ? `${minLoad} kg`
                  : `${minLoad}–${maxLoad} kg`
                : product.section === "PU_COMPONENTS"
                ? "Custom spec"
                : "On request"}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Wheel Dia</dt>
            <dd className="font-mono font-medium text-ink tabular-nums-lining">
              {minDia !== null && maxDia !== null
                ? minDia === maxDia
                  ? `${minDia} mm`
                  : `${minDia}–${maxDia} mm`
                : product.section === "PU_COMPONENTS"
                ? "As per drawing"
                : "On request"}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-ink-muted">Configurations</dt>
            <dd className="truncate font-medium text-ink">
              {types.slice(0, 4).join(" · ")} ({product.variants.length}{" "}
              {product.variants.length === 1 ? "variant" : "variants"})
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <PriceOnRequestBadge />
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-[4px] bg-navy px-3 py-1.5 text-[13px] font-medium text-white hover:bg-navy-800"
          >
            <span>View Specs</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
    </article>
  );
}
