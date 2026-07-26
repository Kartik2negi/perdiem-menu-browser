"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { MenuItem } from "@/lib/types";

export interface CartLine {
  key: string; // itemId + sorted modifier ids, so distinct modifier picks don't merge
  item: MenuItem;
  selectedModifierIds: string[];
  quantity: number;
}

interface CartContextValue {
  lines: CartLine[];
  addItem: (item: MenuItem, selectedModifierIds: string[]) => void;
  removeLine: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  subtotalCents: number;
  currency: string | undefined;
  totalItemCount: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function lineKey(itemId: string, modifierIds: string[]): string {
  return `${itemId}::${[...modifierIds].sort().join(",")}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);

  const addItem = useCallback((item: MenuItem, selectedModifierIds: string[]) => {
    const key = lineKey(item.id, selectedModifierIds);
    setLines((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [...prev, { key, item, selectedModifierIds, quantity: 1 }];
    });
  }, []);

  const removeLine = useCallback((key: string) => {
    setLines((prev) => prev.filter((l) => l.key !== key));
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setLines((prev) => {
      if (quantity <= 0) return prev.filter((l) => l.key !== key);
      return prev.map((l) => (l.key === key ? { ...l, quantity } : l));
    });
  }, []);

  const subtotalCents = useMemo(() => {
    return lines.reduce((sum, line) => {
      const modifiersTotal = line.item.modifierLists
        .flatMap((ml) => ml.modifiers)
        .filter((m) => line.selectedModifierIds.includes(m.id))
        .reduce((s, m) => s + m.priceCents, 0);
      return sum + (line.item.priceCents + modifiersTotal) * line.quantity;
    }, 0);
  }, [lines]);

  const currency = lines[0]?.item.currency;
  const totalItemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  const value: CartContextValue = {
    lines,
    addItem,
    removeLine,
    updateQuantity,
    subtotalCents,
    currency,
    totalItemCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
