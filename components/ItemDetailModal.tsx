"use client";

import Image from "next/image";
import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { formatMoney } from "@/lib/money";
import type { MenuItem } from "@/lib/types";

interface Props {
  item: MenuItem;
  onClose: () => void;
}

export function ItemDetailModal({ item, onClose }: Props) {
  const { addItem } = useCart();
  const [selected, setSelected] = useState<Record<string, string[]>>({}); // modifierListId -> modifierIds

  function toggleModifier(listId: string, modifierId: string, selectionType: "SINGLE" | "MULTIPLE") {
    setSelected((prev) => {
      const current = prev[listId] ?? [];
      if (selectionType === "SINGLE") {
        return { ...prev, [listId]: current.includes(modifierId) ? [] : [modifierId] };
      }
      const next = current.includes(modifierId) ? current.filter((id) => id !== modifierId) : [...current, modifierId];
      return { ...prev, [listId]: next };
    });
  }

  const allSelectedModifierIds = Object.values(selected).flat();

  function handleAddToCart() {
    addItem(item, allSelectedModifierIds);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white sm:rounded-2xl"
      >
        <div className="relative h-48 w-full bg-neutral-100">
          {item.imageUrl ? (
            <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="512px" />
          ) : (
            <div className="flex h-full items-center justify-center text-4xl text-neutral-300">🍽️</div>
          )}
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-neutral-700 shadow"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">{item.name}</h2>
            {item.description && <p className="mt-1 text-sm text-neutral-600">{item.description}</p>}
            <p className="mt-2 text-base font-medium text-neutral-900">{formatMoney(item.priceCents, item.currency)}</p>
          </div>

          {item.modifierLists.map((ml) => (
            <fieldset key={ml.id} className="border-t border-neutral-100 pt-4">
              <legend className="mb-2 text-sm font-semibold text-neutral-800">
                {ml.name}
                <span className="ml-2 text-xs font-normal text-neutral-400">
                  {ml.selectionType === "SINGLE" ? "choose one" : "choose any"}
                </span>
              </legend>
              <div className="flex flex-col gap-2">
                {ml.modifiers.map((mod) => {
                  const checked = (selected[ml.id] ?? []).includes(mod.id);
                  return (
                    <label key={mod.id} className="flex items-center justify-between text-sm text-neutral-700">
                      <span className="flex items-center gap-2">
                        <input
                          type={ml.selectionType === "SINGLE" ? "radio" : "checkbox"}
                          name={ml.id}
                          checked={checked}
                          onChange={() => toggleModifier(ml.id, mod.id, ml.selectionType)}
                          className="h-4 w-4 accent-brand-600"
                        />
                        {mod.name}
                      </span>
                      {mod.priceCents > 0 && <span className="text-neutral-500">+{formatMoney(mod.priceCents, mod.currency)}</span>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <button
            onClick={handleAddToCart}
            className="mt-2 w-full rounded-md bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Add to cart
          </button>
        </div>
      </div>
    </div>
  );
}
