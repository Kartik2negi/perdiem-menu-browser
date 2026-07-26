"use client";

import { useCart } from "@/context/CartContext";
import { formatMoney } from "@/lib/money";

export function CartButton({ onClick }: { onClick: () => void }) {
  const { totalItemCount, subtotalCents, currency } = useCart();

  if (totalItemCount === 0) return null;

  return (
    <button
      onClick={onClick}
      className="fixed bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-neutral-900 px-5 py-3 text-sm font-medium text-white shadow-lg"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-xs">{totalItemCount}</span>
      View cart
      <span className="font-semibold">{formatMoney(subtotalCents, currency ?? "USD")}</span>
    </button>
  );
}
