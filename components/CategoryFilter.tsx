import type { MenuCategory } from "@/lib/types";

interface Props {
  categories: MenuCategory[];
  selectedCategoryId: string | null; // null = "All"
  onChange: (categoryId: string | null) => void;
}

export function CategoryFilter({ categories, selectedCategoryId, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by category">
      <Pill label="All" active={selectedCategoryId === null} onClick={() => onChange(null)} />
      {categories.map((cat) => (
        <Pill key={cat.id} label={cat.name} active={selectedCategoryId === cat.id} onClick={() => onChange(cat.id)} />
      ))}
    </div>
  );
}

function Pill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
        active ? "bg-brand-600 text-white" : "bg-white text-neutral-700 ring-1 ring-neutral-300 hover:bg-neutral-100"
      }`}
    >
      {label}
    </button>
  );
}
