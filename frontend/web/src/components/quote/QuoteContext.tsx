"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useCustomerAuth } from "@/components/account/AuthContext";
import { browserApi } from "@/lib/api";

export interface QuoteCartItem {
  key: string; // variantId || productId
  productId: string;
  productSlug: string;
  productName: string;
  variantId?: string | null;
  sku: string;
  printedCode?: string | null;
  typeLabel: string;
  loadKg?: number | null;
  wheelDiameterMm?: number | null;
  imageUrl?: string | null;
  qty: number;
  note: string;
}

interface QuoteContextValue {
  items: QuoteCartItem[];
  totalCount: number;
  isHydrated: boolean;
  addItem: (item: Omit<QuoteCartItem, "key" | "note"> & { note?: string }) => void;
  updateQty: (key: string, qty: number) => void;
  updateNote: (key: string, note: string) => void;
  removeItem: (key: string) => void;
  clearCart: () => Promise<void>;
}

const STORAGE_KEY = "skym_rfq_cart_v1";
const QuoteContext = createContext<QuoteContextValue | null>(null);

export function QuoteProvider({ children }: { children: React.ReactNode }) {
  const { user, status } = useCustomerAuth();
  const [items, setItems] = useState<QuoteCartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydrate from localStorage initially
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // ignore invalid storage
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Sync to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items, isHydrated]);

  // Sync with backend when authenticated
  useEffect(() => {
    if (status !== "authenticated" || !user?.id || !isHydrated) return;
    let cancelled = false;

    async function syncWithServer() {
      try {
        const data = await browserApi.get("/api/v1/customer/quote-cart");
        if (cancelled || !Array.isArray(data.items)) return;

        // Merge local guest items with server items if local has items not yet on server
        setItems((prev) => {
          const map = new Map<string, QuoteCartItem>();
          for (const srv of data.items) {
            map.set(srv.key, srv);
          }
          for (const loc of prev) {
            if (!map.has(loc.key)) {
              map.set(loc.key, loc);
              void browserApi
                .post("/api/v1/customer/quote-cart", {
                  body: {
                    productId: loc.productId,
                    variantId: loc.variantId ?? null,
                    qty: loc.qty,
                    note: loc.note,
                  },
                })
                .catch(() => {});
            }
          }
          return Array.from(map.values());
        });
      } catch {
        // fallback gracefully to local state
      }
    }

    void syncWithServer();
    return () => {
      cancelled = true;
    };
  }, [status, user?.id, isHydrated]);

  const persistServerChange = useCallback(
    (
      method: "POST" | "PATCH" | "DELETE",
      body: { productId: string; variantId?: string | null; qty?: number; note?: string }
    ) => {
      if (status !== "authenticated") return;
      if (method === "POST") {
        void browserApi
          .post("/api/v1/customer/quote-cart", {
            body: {
              productId: body.productId,
              variantId: body.variantId ?? null,
              qty: body.qty ?? 1,
              note: body.note,
            },
          })
          .catch(() => {});
      } else if (method === "PATCH") {
        void browserApi
          .patch("/api/v1/customer/quote-cart", {
            body: {
              productId: body.productId,
              variantId: body.variantId ?? null,
              qty: body.qty ?? 1,
              note: body.note,
            },
          })
          .catch(() => {});
      } else {
        void browserApi
          .delete("/api/v1/customer/quote-cart", {
            body: {
              productId: body.productId,
              variantId: body.variantId ?? null,
            },
          })
          .catch(() => {});
      }
    },
    [status]
  );

  const addItem = useCallback(
    (incoming: Omit<QuoteCartItem, "key" | "note"> & { note?: string }) => {
      const key = incoming.variantId || incoming.productId;
      const qtyToAdd = Math.max(1, Math.floor(incoming.qty || 1));
      setItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          const updated = prev.map((i) =>
            i.key === key ? { ...i, qty: i.qty + qtyToAdd } : i
          );
          const nextItem = updated.find((i) => i.key === key)!;
          persistServerChange("POST", nextItem);
          return updated;
        }
        const nextItem: QuoteCartItem = {
          ...incoming,
          key,
          qty: qtyToAdd,
          note: incoming.note ?? "",
        };
        persistServerChange("POST", nextItem);
        return [...prev, nextItem];
      });
    },
    [persistServerChange]
  );

  const updateQty = useCallback(
    (key: string, qty: number) => {
      const safeQty = Math.max(1, Math.min(99999, Math.floor(qty || 1)));
      setItems((prev) => {
        const updated = prev.map((i) => (i.key === key ? { ...i, qty: safeQty } : i));
        const item = updated.find((i) => i.key === key);
        if (item) persistServerChange("PATCH", item);
        return updated;
      });
    },
    [persistServerChange]
  );

  const updateNote = useCallback(
    (key: string, note: string) => {
      setItems((prev) => {
        const updated = prev.map((i) => (i.key === key ? { ...i, note } : i));
        const item = updated.find((i) => i.key === key);
        if (item) persistServerChange("PATCH", item);
        return updated;
      });
    },
    [persistServerChange]
  );

  const removeItem = useCallback(
    (key: string) => {
      setItems((prev) => {
        const target = prev.find((i) => i.key === key);
        if (target) {
          persistServerChange("DELETE", {
            productId: target.productId,
            variantId: target.variantId ?? null,
          });
        }
        return prev.filter((i) => i.key !== key);
      });
    },
    [persistServerChange]
  );

  const clearCart = useCallback(async () => {
    setItems([]);
    if (status === "authenticated") {
      await browserApi
        .delete("/api/v1/customer/quote-cart", {
          body: { clearAll: true },
        })
        .catch(() => {});
    }
  }, [status]);

  const totalCount = items.reduce((acc, item) => acc + item.qty, 0);

  return (
    <QuoteContext.Provider
      value={{
        items,
        totalCount,
        isHydrated,
        addItem,
        updateQty,
        updateNote,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </QuoteContext.Provider>
  );
}

export function useQuoteCart() {
  const ctx = useContext(QuoteContext);
  if (!ctx) {
    throw new Error("useQuoteCart must be used within QuoteProvider");
  }
  return ctx;
}
