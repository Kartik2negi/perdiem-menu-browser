import Image from "next/image";
import { formatMoney } from "@/lib/money";
import type { MenuItem } from "@/lib/types";

interface Props {
  item: MenuItem;
  isCurrentlyOrderable: boolean;
  onSelect: () => void;
}

export function ItemCard({ item, isCurrentlyOrderable, onSelect }: Props) {
  return (
    <button
      onClick={onSelect}
      disabled={!isCurrentlyOrderable}
      className={`flex flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white text-left shadow-sm transition-shadow ${
        isCurrentlyOrderable ? "hover:shadow-md" : "cursor-not-allowed opacity-50"
      }`}
    >
      <div className="relative h-36 w-full bg-neutral-100">
        {item.imageUrl ? (
          <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="(max-width: 640px) 50vw, 25vw" />
        ) : (
          <div className="flex h-full items-center justify-center text-3xl text-neutral-300">🍽️</div>
        )}
        {!isCurrentlyOrderable && (
          <span className="absolute right-2 top-2 rounded-full bg-neutral-900/80 px-2 py-0.5 text-xs font-medium text-white">
            Not available now
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="text-sm font-semibold text-neutral-900">{item.name}</h3>
        {item.description && <p className="line-clamp-2 text-xs text-neutral-500">{item.description}</p>}
        <p className="mt-auto pt-1 text-sm font-medium text-neutral-800">{formatMoney(item.priceCents, item.currency)}</p>
      </div>
    </button>
  );
}
