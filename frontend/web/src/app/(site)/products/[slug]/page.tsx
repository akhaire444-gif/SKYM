import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getServerApi } from "@/lib/api";
import { ProductDetailClient } from "@/components/catalog/ProductDetailClient";
import { SpecTable, type VariantRow } from "@/components/catalog/SpecTable";
import { ProductCard } from "@/components/catalog/ProductCard";

export const dynamic = "force-dynamic";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const api = await getServerApi();
  const res = await api
    .get("/api/v1/public/products/{slug}", { params: { slug } })
    .catch(() => null);
  const product = res?.product;
  if (!product || product.status !== "PUBLISHED") {
    return { title: "Product Not Found" };
  }
  return {
    title: product.seoTitle || product.name,
    description: product.seoDescription || product.description,
    openGraph: {
      title: product.seoTitle || product.name,
      description: product.seoDescription || product.description,
      images: product.images[0] ? [{ url: product.images[0].url }] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const api = await getServerApi();
  const res = await api
    .get("/api/v1/public/products/{slug}", { params: { slug } })
    .catch(() => null);
  if (!res?.product || res.product.status !== "PUBLISHED") {
    notFound();
  }

  const { product, related } = res;

  const tags = Array.isArray(product.seriesTags) ? (product.seriesTags as string[]) : [];
  const seriesLabel =
    tags.length > 0
      ? `${tags.join(" | ")} Series`
      : product.series
      ? product.series.name
      : product.section === "PU_COMPONENTS"
      ? "Custom Polyurethane"
      : "SKYM Catalogue";

  const features = Array.isArray(product.features) ? (product.features as string[]) : [];
  const applications = Array.isArray(product.applications)
    ? (product.applications as string[])
    : [];

  const typedVariants: VariantRow[] = product.variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    printedCode: v.printedCode,
    codeIsGenerated: v.codeIsGenerated,
    type: v.type,
    wheelMaterial: v.wheelMaterial,
    wheelDiameterMm: v.wheelDiameterMm,
    loadKg: v.loadKg,
    specs: (v.specs ?? {}) as Record<string, unknown>,
    rawSpecs: (v.rawSpecs ?? {}) as Record<string, unknown>,
    needsVerification: v.needsVerification,
    verificationNote: v.verificationNote,
  }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    category: product.category.name,
    brand: {
      "@type": "Brand",
      name: "SKYM TECH SOLUTIONS",
    },
    image: product.images.map((im) => im.url),
    sku: product.variants[0]?.printedCode || product.slug,
  };

  return (
    <div className="mx-auto max-w-container-max px-4 py-8 sm:px-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-[12px] text-ink-muted">
        <Link href="/" className="hover:text-navy">
          Home
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-navy">
          Products
        </Link>
        <span>/</span>
        <Link href={`/categories/${product.category.slug}`} className="hover:text-navy">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="font-medium text-navy">{product.name}</span>
      </nav>

      <ProductDetailClient
        product={{
          id: product.id,
          slug: product.slug,
          name: product.name,
          section: product.section,
          description: product.description,
          features,
          applications,
          warrantyBadge: product.warrantyBadge,
          sourcePage: product.sourcePage,
          seriesLabel,
          category: { slug: product.category.slug, name: product.category.name },
          images: product.images,
        }}
        variants={typedVariants}
      />

      {/* Hero Spec Table */}
      <div className="mt-10">
        <SpecTable
          productId={product.id}
          productSlug={product.slug}
          productName={product.name}
          imageUrl={product.images[0]?.url}
          columns={product.specColumns}
          variants={typedVariants}
        />
      </div>

      {/* Related Products */}
      {related.length > 0 ? (
        <section className="mt-12 border-t border-rule pt-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-[20px] font-bold text-navy">
              Related Products
            </h2>
            <Link
              href={`/categories/${product.category.slug}`}
              className="text-[13px] font-semibold text-navy hover:underline"
            >
              View all in {product.category.name}
            </Link>
          </div>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
