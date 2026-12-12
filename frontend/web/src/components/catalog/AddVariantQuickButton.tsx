"use client";

import React, { useState } from "react";
import { Check, Plus } from "lucide-react";
import { useQuoteCart } from "@/components/quote/QuoteContext";

interface AddVariantQuickButtonProps {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  sku: string;
  printedCode?: string | null;
  typeLabel: string;
  loadKg?: number | null;
  wheelDiameterMm?: number | null;
  imageUrl?: string | null;
}

export function AddVariantQuickButton(props: AddVariantQuickButtonProps) {
  const { addItem } = useQuoteCart();
  const [added, setAdded] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        addItem({
          ...props,
          qty: 1,
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 1400);
      }}
      className={`inline-flex min-h-[36px] items-center gap-1 rounded-[4px] px-3 text-[12px] font-semibold transition-colors ${
        added ? "bg-status-successInk text-white" : "bg-orange text-navy-950 hover:bg-[#F37D47]"
      }`}
    >
      {added ? (
        <>
          <Check className="h-3.5 w-3.5" strokeWidth={2} />
          Added
        </>
      ) : (
        <>
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          Add to Quote
        </>
      )}
    </button>
  );
}
