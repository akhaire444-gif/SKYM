import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import { COMPANY_DEFAULTS, VARIANT_TYPE_LABELS } from "../config/constants.js";

export interface SpecSheetPdfData {
  product: {
    name: string;
    slug: string;
    section: string;
    description: string;
    warrantyBadge: boolean;
    sourcePage: number;
    category: { name: string };
    series: { name: string } | null;
    features: string[];
    applications: string[];
    specColumns: Array<{ id: string; key: string; label: string; unit: string }>;
    variants: Array<{ id: string; specs: Record<string, unknown> }>;
  };
  settings: {
    companyName: string;
    address: string;
    puMobile: string;
    castersMobile: string;
  };
}

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 9, fontFamily: "Helvetica", color: "#0E1726" },
  header: {
    backgroundColor: "#07223F",
    color: "#FFFFFF",
    padding: 14,
    marginBottom: 14,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  title: { fontSize: 14, fontWeight: "bold", color: "#07223F", marginBottom: 4 },
  meta: { fontSize: 9, color: "#4A5568", marginBottom: 10 },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#07223F",
    marginTop: 10,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#D8D5CD",
    paddingBottom: 2,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#07223F",
    color: "#FFFFFF",
    paddingVertical: 5,
    paddingHorizontal: 4,
    fontWeight: "bold",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#D8D5CD",
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  cell: { flex: 1, fontSize: 8, paddingRight: 4 },
  noteBox: {
    marginTop: 12,
    padding: 8,
    backgroundColor: "#F5F4F0",
    borderWidth: 1,
    borderColor: "#D8D5CD",
    fontSize: 8,
    color: "#4A5568",
  },
});

export function buildSpecSheetPdfDocument({ product, settings }: SpecSheetPdfData) {
  const companyName = settings.companyName || COMPANY_DEFAULTS.name;
  const address = settings.address || COMPANY_DEFAULTS.address;
  const puMobile = settings.puMobile || COMPANY_DEFAULTS.puMobile;
  const castersMobile = settings.castersMobile || COMPANY_DEFAULTS.castersMobile;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={{ fontSize: 13, fontWeight: "bold" }}>{companyName}</Text>
            <Text style={{ fontSize: 8, marginTop: 2 }}>{COMPANY_DEFAULTS.subtitle}</Text>
            <Text style={{ fontSize: 8, marginTop: 2 }}>{address}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 9, fontWeight: "bold", color: "#EE682B" }}>
              TECHNICAL SPEC SHEET
            </Text>
            <Text style={{ fontSize: 8, marginTop: 2 }}>
              PU: {puMobile} | Casters: {castersMobile}
            </Text>
            <Text style={{ fontSize: 8, marginTop: 2 }}>
              Catalogue Ref: Page {product.sourcePage}
            </Text>
          </View>
        </View>

        <Text style={styles.title}>{product.name}</Text>
        <Text style={styles.meta}>
          Category: {product.category.name}
          {product.series ? ` | Series: ${product.series.name}` : ""}
          {product.warrantyBadge ? " | Warranty and test certificate given" : ""}
          {" | Price on request"}
        </Text>

        <Text style={{ fontSize: 9, lineHeight: 1.4 }}>{product.description}</Text>

        <View style={{ flexDirection: "row", gap: 16, marginTop: 6 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Key Features</Text>
            {product.features.map((f, idx) => (
              <Text key={idx} style={{ fontSize: 8, marginBottom: 2 }}>
                • {f}
              </Text>
            ))}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Typical Applications</Text>
            {product.applications.map((a, idx) => (
              <Text key={idx} style={{ fontSize: 8, marginBottom: 2 }}>
                • {a}
              </Text>
            ))}
          </View>
        </View>

        <Text style={styles.sectionTitle}>Specifications &amp; Variants</Text>
        <View style={styles.tableHeader}>
          {product.specColumns.map((col) => (
            <Text key={col.id} style={styles.cell}>
              {col.label}
              {col.unit ? ` (${col.unit})` : ""}
            </Text>
          ))}
        </View>
        {product.variants.map((v) => {
          const specs = v.specs ?? {};
          return (
            <View key={v.id} style={styles.tableRow} wrap={false}>
              {product.specColumns.map((col) => {
                let val =
                  specs[col.key] !== undefined && specs[col.key] !== null
                    ? String(specs[col.key])
                    : "—";
                if (col.key === "type") {
                  val = VARIANT_TYPE_LABELS[val] ?? val;
                }
                return (
                  <Text key={col.id} style={styles.cell}>
                    {val}
                  </Text>
                );
              })}
            </View>
          );
        })}

        {product.section === "PU_COMPONENTS" ? (
          <View style={styles.noteBox}>
            <Text>{COMPANY_DEFAULTS.puDisclaimer}</Text>
          </View>
        ) : null}
      </Page>
    </Document>
  );
}
