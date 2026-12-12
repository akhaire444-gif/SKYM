import { getServerApi } from "@/lib/api";
import { ProductEditorClient } from "@/components/admin/ProductEditorClient";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const api = await getServerApi();
  const { categories, series: seriesList } = await api.get("/api/v1/admin/products/meta");

  return (
    <ProductEditorClient
      initialProduct={{
        name: "",
        slug: "",
        categoryId: categories[0]?.id ?? "",
        seriesId: seriesList[0]?.id ?? null,
        seriesTags: [],
        section: "CASTERS_WHEELS_TROLLEYS",
        description: "",
        features: [],
        applications: [],
        warrantyBadge: false,
        sourcePage: 10,
        status: "PUBLISHED",
        seoTitle: "",
        seoDescription: "",
        images: [],
        specColumns: [
          { key: "modelCode", label: "Model Code", unit: "", order: 1 },
          { key: "type", label: "Type", unit: "", order: 2 },
          { key: "wheelSize", label: "Wheel Dia × Width", unit: "mm", order: 3 },
          { key: "loadCapacity", label: "Load Capacity", unit: "kg", order: 4 },
        ],
        variants: [
          {
            sku: "",
            printedCode: "",
            codeIsGenerated: false,
            type: "SWIVEL",
            wheelMaterial: "PU",
            wheelDiameterMm: null,
            loadKg: null,
            needsVerification: false,
            verificationNote: null,
            specs: {},
            rawSpecs: {},
          },
        ],
      }}
      categories={categories}
      seriesList={seriesList}
      duplicateWarnings={[]}
    />
  );
}
