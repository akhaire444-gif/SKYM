import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import { calculateQuotationTotals, COMPANY_DEFAULTS, formatInr } from "../config/constants.js";

export interface QuotationPdfData {
  ref: string;
  status: string;
  createdAt: Date;
  validUntil: Date | null;
  gstRate: number;
  notes: string;
  customerName: string;
  customerCompany: string;
  customerPhone: string;
  customerEmail: string;
  customerCity: string;
  lines: Array<{
    sku: string;
    description: string;
    qty: number;
    unitPrice: number;
  }>;
  settings: {
    companyName: string;
    subtitle: string;
    address: string;
    puMobile: string;
    castersMobile: string;
    email: string;
    gstin: string;
    quotationTerms: string;
  };
}

const styles = StyleSheet.create({
  page: { padding: 30, fontSize: 9, fontFamily: "Helvetica", color: "#0E1726" },
  banner: {
    backgroundColor: "#07223F",
    color: "#FFFFFF",
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 3,
    borderBottomColor: "#EE682B",
  },
  metaGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#D8D5CD",
  },
  tableHead: {
    flexDirection: "row",
    backgroundColor: "#07223F",
    color: "#FFFFFF",
    paddingVertical: 6,
    paddingHorizontal: 6,
    marginTop: 14,
    fontWeight: "bold",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#D8D5CD",
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  totalsBox: {
    alignSelf: "flex-end",
    width: 220,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#D8D5CD",
    backgroundColor: "#F5F4F0",
    padding: 10,
  },
  totalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  grandTotalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#07223F",
    fontWeight: "bold",
    fontSize: 11,
    color: "#07223F",
  },
  termsBox: {
    marginTop: 18,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#D8D5CD",
  },
});

export function buildQuotationPdfDocument(data: QuotationPdfData) {
  const totals = calculateQuotationTotals(data.lines, data.gstRate);
  const { settings } = data;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header Banner — blank optional fields (GSTIN, email) are omitted cleanly */}
        <View style={styles.banner}>
          <View style={{ maxWidth: "62%" }}>
            <Text style={{ fontSize: 14, fontWeight: "bold" }}>
              {settings.companyName || COMPANY_DEFAULTS.name}
            </Text>
            <Text style={{ fontSize: 8, marginTop: 2, color: "#CBD5E1" }}>
              {settings.subtitle || COMPANY_DEFAULTS.subtitle}
            </Text>
            <Text style={{ fontSize: 8, marginTop: 4 }}>
              {settings.address || COMPANY_DEFAULTS.address}
            </Text>
            <Text style={{ fontSize: 8, marginTop: 2 }}>
              Mobile: {settings.puMobile || COMPANY_DEFAULTS.puMobile} (PU) |{" "}
              {settings.castersMobile || COMPANY_DEFAULTS.castersMobile} (Casters)
            </Text>
            {settings.email ? (
              <Text style={{ fontSize: 8, marginTop: 2 }}>Email: {settings.email}</Text>
            ) : null}
            {settings.gstin ? (
              <Text style={{ fontSize: 8, marginTop: 2 }}>GSTIN: {settings.gstin}</Text>
            ) : null}
          </View>

          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 15, fontWeight: "bold", color: "#EE682B" }}>
              QUOTATION
            </Text>
            <Text style={{ fontSize: 10, fontWeight: "bold", marginTop: 4 }}>
              {data.ref}
            </Text>
            <Text style={{ fontSize: 8, marginTop: 4 }}>
              Date: {data.createdAt.toISOString().slice(0, 10)}
            </Text>
            {data.validUntil ? (
              <Text style={{ fontSize: 8, marginTop: 2 }}>
                Valid until: {data.validUntil.toISOString().slice(0, 10)}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Customer Block */}
        <View style={styles.metaGrid}>
          <View>
            <Text style={{ fontSize: 8, fontWeight: "bold", color: "#4A5568" }}>
              QUOTATION FOR
            </Text>
            <Text style={{ fontSize: 10, fontWeight: "bold", marginTop: 3 }}>
              {data.customerCompany || data.customerName}
            </Text>
            {data.customerCompany ? (
              <Text style={{ fontSize: 9, marginTop: 1 }}>Attn: {data.customerName}</Text>
            ) : null}
            {data.customerCity ? (
              <Text style={{ fontSize: 8, color: "#4A5568", marginTop: 2 }}>
                {data.customerCity}
              </Text>
            ) : null}
            {data.customerPhone ? (
              <Text style={{ fontSize: 8, marginTop: 2 }}>Phone: {data.customerPhone}</Text>
            ) : null}
            {data.customerEmail ? (
              <Text style={{ fontSize: 8, marginTop: 1 }}>Email: {data.customerEmail}</Text>
            ) : null}
          </View>
        </View>

        {/* Line Items */}
        <View style={styles.tableHead}>
          <Text style={{ width: 26 }}>Sr.</Text>
          <Text style={{ width: 90 }}>Model / SKU</Text>
          <Text style={{ flex: 1 }}>Description</Text>
          <Text style={{ width: 40, textAlign: "right" }}>Qty</Text>
          <Text style={{ width: 78, textAlign: "right" }}>Unit Price</Text>
          <Text style={{ width: 84, textAlign: "right" }}>Amount</Text>
        </View>

        {data.lines.map((line, idx) => (
          <View key={idx} style={styles.tableRow} wrap={false}>
            <Text style={{ width: 26 }}>{idx + 1}</Text>
            <Text style={{ width: 90, fontWeight: "bold" }}>{line.sku}</Text>
            <Text style={{ flex: 1, paddingRight: 6 }}>{line.description}</Text>
            <Text style={{ width: 40, textAlign: "right" }}>{line.qty}</Text>
            <Text style={{ width: 78, textAlign: "right" }}>
              {formatInr(line.unitPrice)}
            </Text>
            <Text style={{ width: 84, textAlign: "right", fontWeight: "bold" }}>
              {formatInr(line.qty * line.unitPrice)}
            </Text>
          </View>
        ))}

        {/* Totals & CGST/SGST Split */}
        <View style={styles.totalsBox}>
          <View style={styles.totalLine}>
            <Text>Subtotal</Text>
            <Text>{formatInr(totals.subtotal)}</Text>
          </View>
          <View style={styles.totalLine}>
            <Text>CGST ({totals.cgstRate}%)</Text>
            <Text>{formatInr(totals.cgst)}</Text>
          </View>
          <View style={styles.totalLine}>
            <Text>SGST ({totals.sgstRate}%)</Text>
            <Text>{formatInr(totals.sgst)}</Text>
          </View>
          <View style={styles.grandTotalLine}>
            <Text>Grand Total</Text>
            <Text>{formatInr(totals.grandTotal)}</Text>
          </View>
        </View>

        {/* Notes & Terms (omitted if both blank) */}
        {(data.notes || settings.quotationTerms) ? (
          <View style={styles.termsBox}>
            {data.notes ? (
              <View style={{ marginBottom: 8 }}>
                <Text style={{ fontSize: 8, fontWeight: "bold", color: "#07223F" }}>
                  QUOTATION NOTES
                </Text>
                <Text style={{ fontSize: 8, marginTop: 2, lineHeight: 1.4 }}>{data.notes}</Text>
              </View>
            ) : null}
            {settings.quotationTerms ? (
              <View>
                <Text style={{ fontSize: 8, fontWeight: "bold", color: "#07223F" }}>
                  TERMS &amp; CONDITIONS
                </Text>
                <Text style={{ fontSize: 8, marginTop: 2, lineHeight: 1.4 }}>
                  {settings.quotationTerms}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </Page>
    </Document>
  );
}
