"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { CheckCircle2, Paperclip } from "lucide-react";
import Link from "next/link";
import { CUSTOM_ENQUIRY_FIELDS, COMPANY_DEFAULTS } from "@skym/catalogue";
import type { QuoteCartItem } from "./QuoteContext";

interface EnquiryFormProps {
  defaultType?: "QUOTE" | "CUSTOM_DEVELOPMENT" | "GENERAL";
  items?: QuoteCartItem[];
  onSuccess?: (ref: string) => void;
  showCustomPuFields?: boolean;
}

export function EnquiryForm({
  defaultType = "QUOTE",
  items = [],
  onSuccess,
  showCustomPuFields = false,
}: EnquiryFormProps) {
  const { data: session } = useSession();
  const [enquiryType, setEnquiryType] = useState<"QUOTE" | "CUSTOM_DEVELOPMENT" | "GENERAL">(
    defaultType
  );
  const [contactName, setContactName] = useState(session?.user?.name ?? "");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(session?.user?.email ?? "");
  const [city, setCity] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [customSpecs, setCustomSpecs] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (session?.user) {
      setContactName((prev) => prev || session.user.name || "");
      setEmail((prev) => prev || session.user.email || "");
    }
  }, [session?.user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload = {
        type: enquiryType,
        contactName,
        companyName,
        phone,
        email,
        city,
        message,
        website,
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId ?? null,
          qty: i.qty,
          note: i.note,
        })),
        customSpecs: enquiryType === "CUSTOM_DEVELOPMENT" ? customSpecs : undefined,
      };

      let res: Response;
      if (files.length > 0) {
        const fd = new FormData();
        fd.set("payload", JSON.stringify(payload));
        for (const f of files) fd.append("files", f);
        res = await fetch("/api/enquiries", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to submit enquiry. Please verify required fields.");
        return;
      }

      setSubmittedRef(json.ref);
      if (onSuccess) onSuccess(json.ref);
    } catch {
      setError("Network error while submitting enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedRef) {
    return (
      <div className="rounded-[4px] border border-status-successInk/30 bg-status-successBg p-6 text-status-successInk">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
          <div>
            <h3 className="font-display text-[18px] font-bold">
              Enquiry Submitted ({submittedRef})
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed">
              Your request has been logged with SKYM TECH SOLUTIONS. Save reference{" "}
              <strong className="font-mono">{submittedRef}</strong> for follow-up.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {session?.user ? (
                <Link
                  href="/my-enquiries"
                  className="inline-flex min-h-[40px] items-center rounded-[4px] bg-navy px-4 text-[13px] font-semibold text-white"
                >
                  Track in My Enquiries
                </Link>
              ) : (
                <Link
                  href="/register"
                  className="inline-flex min-h-[40px] items-center rounded-[4px] bg-navy px-4 text-[13px] font-semibold text-white"
                >
                  Create Account to Track Future Enquiries
                </Link>
              )}
              <Link
                href="/products"
                className="inline-flex min-h-[40px] items-center rounded-[4px] border border-rule-strong bg-white px-4 text-[13px] font-medium text-ink"
              >
                Continue Browsing
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-[4px] border border-rule bg-white p-5">
      <div className="border-b border-rule pb-3">
        <h2 className="font-display text-[18px] font-bold text-navy">
          {enquiryType === "CUSTOM_DEVELOPMENT"
            ? "Custom Polyurethane Development Enquiry"
            : enquiryType === "GENERAL"
            ? "Send General Enquiry"
            : "Submit Request for Quote"}
        </h2>
        <p className="mt-0.5 text-[12px] text-ink-muted">
          No online payment. Quotations are issued on formal review.
        </p>
      </div>

      {/* Type Tabs (hidden if strictly general contact) */}
      {defaultType !== "GENERAL" ? (
        <div className="grid grid-cols-2 gap-2 rounded-[4px] bg-canvas-well p-1">
          <button
            type="button"
            onClick={() => setEnquiryType("QUOTE")}
            className={`min-h-[38px] rounded-[4px] text-[12px] font-semibold transition-colors ${
              enquiryType === "QUOTE" ? "bg-navy text-white" : "text-ink-muted hover:text-navy"
            }`}
          >
            Standard Quote
          </button>
          <button
            type="button"
            onClick={() => setEnquiryType("CUSTOM_DEVELOPMENT")}
            className={`min-h-[38px] rounded-[4px] text-[12px] font-semibold transition-colors ${
              enquiryType === "CUSTOM_DEVELOPMENT"
                ? "bg-navy text-white"
                : "text-ink-muted hover:text-navy"
            }`}
          >
            Custom PU Development
          </button>
        </div>
      ) : null}

      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website-field">Website</label>
        <input
          id="website-field"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="enq-name" className="block text-[12px] font-semibold text-navy">
            Full Name *
          </label>
          <input
            id="enq-name"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[14px] text-ink"
          />
        </div>
        <div>
          <label htmlFor="enq-company" className="block text-[12px] font-semibold text-navy">
            Company Name
          </label>
          <input
            id="enq-company"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[14px] text-ink"
          />
        </div>
        <div>
          <label htmlFor="enq-phone" className="block text-[12px] font-semibold text-navy">
            Phone / Mobile *
          </label>
          <input
            id="enq-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 font-mono text-[14px] text-ink"
          />
        </div>
        <div>
          <label htmlFor="enq-email" className="block text-[12px] font-semibold text-navy">
            Email
          </label>
          <input
            id="enq-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[14px] text-ink"
          />
        </div>
      </div>

      <div>
        <label htmlFor="enq-city" className="block text-[12px] font-semibold text-navy">
          City / Location
        </label>
        <input
          id="enq-city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="mt-1 h-[44px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[14px] text-ink"
        />
      </div>

      {/* Customer-input fields from catalogue p. 7 when in Custom PU mode */}
      {(showCustomPuFields || enquiryType === "CUSTOM_DEVELOPMENT") ? (
        <div className="space-y-3 rounded-[4px] border border-rule bg-canvas p-3.5">
          <p className="font-display text-[13px] font-bold text-navy">
            Preferred Technical Information (Catalogue p. 7)
          </p>
          {CUSTOM_ENQUIRY_FIELDS.map((field) => (
            <div key={field.key}>
              <label
                htmlFor={`pu-${field.key}`}
                className="block text-[12px] font-semibold text-navy"
              >
                {field.label}
              </label>
              <input
                id={`pu-${field.key}`}
                value={customSpecs[field.key] ?? ""}
                onChange={(e) =>
                  setCustomSpecs((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                placeholder={field.guidance}
                className="mt-1 h-[40px] w-full rounded-[4px] border border-rule-strong bg-white px-3 text-[13px] text-ink placeholder:text-ink-subtle"
              />
            </div>
          ))}
          <p className="text-[11px] text-ink-muted">{COMPANY_DEFAULTS.puDisclaimer}</p>
        </div>
      ) : null}

      <div>
        <label htmlFor="enq-message" className="block text-[12px] font-semibold text-navy">
          Application Details / Message
        </label>
        <textarea
          id="enq-message"
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Specify floor surface, mounting requirement, delivery schedule, or any special notes..."
          className="mt-1 w-full rounded-[4px] border border-rule-strong bg-white p-3 text-[14px] text-ink placeholder:text-ink-subtle"
        />
      </div>

      <div>
        <label htmlFor="enq-files" className="block text-[12px] font-semibold text-navy">
          Optional Drawing / Sample Photo (PDF, PNG, JPG, DXF, STEP · max 10 MB)
        </label>
        <div className="mt-1 flex items-center gap-2 rounded-[4px] border border-dashed border-rule-strong bg-canvas px-3 py-2.5">
          <Paperclip className="h-4 w-4 shrink-0 text-ink-muted" />
          <input
            id="enq-files"
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.webp,.dxf,.dwg,.step,.stp"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            className="w-full text-[12px] text-ink-muted"
          />
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-[4px] border border-status-dangerInk/30 bg-status-dangerBg px-3 py-2 text-[13px] text-status-dangerInk"
        >
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="min-h-[44px] w-full rounded-[4px] bg-orange px-4 text-[14px] font-semibold text-navy-950 hover:bg-[#F37D47] active:bg-[#E05E22] disabled:opacity-60"
      >
        {submitting ? "Submitting..." : "Submit Request for Quote"}
      </button>
    </form>
  );
}
