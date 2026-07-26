"use client";

import { useCart } from "@/context/CartContext";
import { formatMoney } from "@/lib/money";

export function CartDrawer({ onClose }: { onClose: () => void }) {
  const { lines, removeLine, updateQuantity, subtotalCents, currency } = useCart();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Cart"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-neutral-100 p-4">
          <h2 className="text-lg font-semibold text-neutral-900">Your cart</h2>
          <button
            onClick={onClose}
            aria-label="Close cart"
            className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100"
          >
            ✕
          </button>
        </div>

        {lines.length === 0 ? (
          <p className="p-6 text-center text-sm text-neutral-500">Your cart is empty.</p>
        ) : (
          <div className="flex flex-col divide-y divide-neutral-100">
            {lines.map((line) => {
              const modifiers = line.item.modifierLists
                .flatMap((ml) => ml.modifiers)
                .filter((m) => line.selectedModifierIds.includes(m.id));
              const lineTotal =
                (line.item.priceCents + modifiers.reduce((s, m) => s + m.priceCents, 0)) * line.quantity;

              return (
                <div key={line.key} className="flex items-start justify-between gap-3 p-4">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-neutral-900">{line.item.name}</p>
                    {modifiers.length > 0 && (
                      <p className="text-xs text-neutral-500">{modifiers.map((m) => m.name).join(", ")}</p>
                    )}
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(line.key, line.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-neutral-300 text-sm"
                      >
                        −
                      </button>
                      <span className="w-4 text-center text-sm">{line.quantity}</span>
                      <button
                        onClick={() => updateQuantity(line.key, line.quantity + 1)}
                        aria-label="Increase quantity"
                        className="flex h-6 w-6 items-center justify-center rounded-full border border-neutral-300 text-sm"
                      >
                        +
                      </button>
                      <button
                        onClick={() => removeLine(line.key)}
                        className="ml-2 text-xs font-medium text-neutral-400 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-neutral-800">{formatMoney(lineTotal, line.item.currency)}</p>
                </div>
              );
            })}
          </div>
        )}

        {lines.length > 0 && (
          <div className="flex items-center justify-between border-t border-neutral-100 p-4">
            <span className="text-sm font-medium text-neutral-600">Subtotal</span>
            <span className="text-base font-semibold text-neutral-900">{formatMoney(subtotalCents, currency ?? "USD")}</span>
          </div>
        )}
      </div>
    </div>
  );
}
