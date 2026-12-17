"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { BagItem } from "@/types";

const BAG_STORAGE_KEY = "roastcraft_bag_items";
const ORDERS_STORAGE_KEY = "roastcraft_recent_order_codes";

interface BagContextValue {
  items: BagItem[];
  itemCount: number;
  subtotalCents: number;
  bagOpen: boolean;
  setBagOpen: (open: boolean) => void;
  addItem: (item: Omit<BagItem, "uid">) => void;
  updateQuantity: (uid: string, delta: number) => void;
  removeItem: (uid: string) => void;
  clearBag: () => void;
  recentOrderCodes: string[];
  rememberOrderCode: (code: string) => void;
}

const BagContext = createContext<BagContextValue | null>(null);

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<BagItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [recentOrderCodes, setRecentOrderCodes] = useState<string[]>([]);

  useEffect(() => {
    try {
      const savedBag = window.localStorage.getItem(BAG_STORAGE_KEY);
      if (savedBag) setItems(JSON.parse(savedBag));
      const savedCodes = window.localStorage.getItem(ORDERS_STORAGE_KEY);
      if (savedCodes) setRecentOrderCodes(JSON.parse(savedCodes));
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(items));
    } catch {
      return;
    }
  }, [items]);

  const addItem = useCallback((incoming: Omit<BagItem, "uid">) => {
    const signature = [
      incoming.drink.id,
      incoming.size,
      incoming.temperature,
      incoming.milk,
      incoming.espresso_shots,
      incoming.notes.trim().toLowerCase(),
    ].join("|");

    setItems((prev) => {
      const existing = prev.find((i) => i.uid === signature);
      if (existing) {
        return prev.map((i) =>
          i.uid === signature
            ? { ...i, quantity: Math.min(10, i.quantity + incoming.quantity) }
            : i
        );
      }
      return [...prev, { ...incoming, uid: signature }];
    });
  }, []);

  const updateQuantity = useCallback((uid: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.uid === uid ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((uid: string) => {
    setItems((prev) => prev.filter((item) => item.uid !== uid));
  }, []);

  const clearBag = useCallback(() => {
    setItems([]);
  }, []);

  const rememberOrderCode = useCallback((code: string) => {
    setRecentOrderCodes((prev) => {
      const next = [code, ...prev.filter((c) => c !== code)].slice(0, 8);
      try {
        window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalCents = useMemo(
    () => items.reduce((sum, item) => sum + item.unit_price_cents * item.quantity, 0),
    [items]
  );

  const value = useMemo<BagContextValue>(
    () => ({
      items,
      itemCount,
      subtotalCents,
      bagOpen,
      setBagOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearBag,
      recentOrderCodes,
      rememberOrderCode,
    }),
    [
      items,
      itemCount,
      subtotalCents,
      bagOpen,
      addItem,
      updateQuantity,
      removeItem,
      clearBag,
      recentOrderCodes,
      rememberOrderCode,
    ]
  );

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): BagContextValue {
  const ctx = useContext(BagContext);
  if (!ctx) {
    throw new Error("useBag must be used inside BagProvider");
  }
  return ctx;
}
