import { isAvailableNow } from "@/lib/availability";
import type { MenuCategory, MenuItem } from "@/lib/types";
import { ItemCard } from "./ItemCard";
import { EmptyView } from "./StatusView";

interface Props {
  categories: MenuCategory[];
  items: MenuItem[];
  timezone: string;
  onSelectItem: (item: MenuItem) => void;
}

export function ItemGrid({ categories, items, timezone, onSelectItem }: Props) {
  if (items.length === 0) {
    return (
      <EmptyView
        title="No items match here"
        message="Try a different location, category, or search term."
      />
    );
  }

  const categoriesWithItems = categories
    .map((cat) => ({ category: cat, items: items.filter((i) => i.categoryIds.includes(cat.id)) }))
    .filter((group) => group.items.length > 0);

  // Items that don't map to any known category (edge case worth handling
  // rather than silently dropping the item from the menu).
  const uncategorized = items.filter((i) => i.categoryIds.length === 0 || !categories.some((c) => i.categoryIds.includes(c.id)));

  return (
    <div className="flex flex-col gap-8">
      {categoriesWithItems.map(({ category, items: groupItems }) => (
        <section key={category.id} aria-labelledby={`cat-${category.id}`}>
          <h2 id={`cat-${category.id}`} className="mb-3 text-lg font-semibold text-neutral-900">
            {category.name}
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {groupItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                isCurrentlyOrderable={isAvailableNow(item.availability, timezone)}
                onSelect={() => onSelectItem(item)}
              />
            ))}
          </div>
        </section>
      ))}

      {uncategorized.length > 0 && (
        <section aria-labelledby="cat-other">
          <h2 id="cat-other" className="mb-3 text-lg font-semibold text-neutral-900">
            Other
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {uncategorized.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                isCurrentlyOrderable={isAvailableNow(item.availability, timezone)}
                onSelect={() => onSelectItem(item)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
