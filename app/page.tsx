"use client";

import { useEffect, useMemo, useState } from "react";
import { CartButton } from "@/components/CartButton";
import { CartDrawer } from "@/components/CartDrawer";
import { CategoryFilter } from "@/components/CategoryFilter";
import { ItemDetailModal } from "@/components/ItemDetailModal";
import { ItemGrid } from "@/components/ItemGrid";
import { LocationSwitcher } from "@/components/LocationSwitcher";
import { SearchBar } from "@/components/SearchBar";
import { EmptyView, ErrorView, LoadingView } from "@/components/StatusView";
import { useMenuData } from "@/hooks/useMenuData";
import type { MenuItem } from "@/lib/types";

export default function HomePage() {
  const state = useMenuData();

  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // Default to the first location once locations load. A real app might
  // persist the guest's last choice or use geolocation, but that's outside
  // this challenge's scope.
  useEffect(() => {
    if (state.status === "ready" && !selectedLocationId) {
      const first = state.locations[0];
      if (first) setSelectedLocationId(first.id);
    }
  }, [state, selectedLocationId]);

  if (state.status === "loading") {
    return (
      <Shell>
        <LoadingView label="Loading the menu…" />
      </Shell>
    );
  }

  if (state.status === "error") {
    return (
      <Shell>
        <ErrorView message={state.message} onRetry={state.retry} />
      </Shell>
    );
  }

  const { locations, catalog } = state;

  if (locations.length === 0) {
    return (
      <Shell>
        <EmptyView title="No locations found" message="This Square sandbox account has no active locations yet." />
      </Shell>
    );
  }

  // We already returned above if `locations` were empty, so this fallback
  // always has a value — but noUncheckedIndexedAccess can't see that, so we
  // fail loudly instead of silently widening the type with a `!` assertion.
  const fallbackLocation = locations[0];
  if (!fallbackLocation) {
    throw new Error("Unreachable: locations.length was checked above.");
  }
  const selectedLocation = locations.find((l) => l.id === selectedLocationId) ?? fallbackLocation;

  return (
    <Shell>
      <PageBody
        catalogCategories={catalog.categories}
        allItems={catalog.items}
        locations={locations}
        selectedLocationId={selectedLocation.id}
        selectedLocationTimezone={selectedLocation.timezone}
        selectedCategoryId={selectedCategoryId}
        search={search}
        onLocationChange={setSelectedLocationId}
        onCategoryChange={setSelectedCategoryId}
        onSearchChange={setSearch}
        onSelectItem={setActiveItem}
      />

      {activeItem && <ItemDetailModal item={activeItem} onClose={() => setActiveItem(null)} />}
      {cartOpen && <CartDrawer onClose={() => setCartOpen(false)} />}
      <CartButton onClick={() => setCartOpen(true)} />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-neutral-900">Per Diem Menu Browser</h1>
        <p className="text-sm text-neutral-500">Built on Square&apos;s Catalog &amp; Locations APIs</p>
      </header>
      {children}
    </main>
  );
}

interface PageBodyProps {
  catalogCategories: import("@/lib/types").MenuCategory[];
  allItems: MenuItem[];
  locations: import("@/lib/types").SquareLocation[];
  selectedLocationId: string;
  selectedLocationTimezone: string;
  selectedCategoryId: string | null;
  search: string;
  onLocationChange: (id: string) => void;
  onCategoryChange: (id: string | null) => void;
  onSearchChange: (value: string) => void;
  onSelectItem: (item: MenuItem) => void;
}

function PageBody({
  catalogCategories,
  allItems,
  locations,
  selectedLocationId,
  selectedLocationTimezone,
  selectedCategoryId,
  search,
  onLocationChange,
  onCategoryChange,
  onSearchChange,
  onSelectItem,
}: PageBodyProps) {
  const itemsAtLocation = useMemo(
    () => allItems.filter((item) => item.locationIds.includes(selectedLocationId)),
    [allItems, selectedLocationId]
  );

  const filteredItems = useMemo(() => {
    let items = itemsAtLocation;

    if (selectedCategoryId) {
      items = items.filter((i) => i.categoryIds.includes(selectedCategoryId));
    }

    const query = search.trim().toLowerCase();
    if (query) {
      items = items.filter(
        (i) => i.name.toLowerCase().includes(query) || i.description?.toLowerCase().includes(query)
      );
    }

    return items;
  }, [itemsAtLocation, selectedCategoryId, search]);

  // Only show category pills relevant to what's actually at this location,
  // so a guest never taps a filter that immediately dead-ends.
  const categoriesAtLocation = useMemo(
    () => catalogCategories.filter((cat) => itemsAtLocation.some((i) => i.categoryIds.includes(cat.id))),
    [catalogCategories, itemsAtLocation]
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <LocationSwitcher locations={locations} selectedLocationId={selectedLocationId} onChange={onLocationChange} />
        <div className="w-full sm:w-72">
          <SearchBar value={search} onChange={onSearchChange} />
        </div>
      </div>

      <CategoryFilter categories={categoriesAtLocation} selectedCategoryId={selectedCategoryId} onChange={onCategoryChange} />

      <ItemGrid
        categories={categoriesAtLocation}
        items={filteredItems}
        timezone={selectedLocationTimezone}
        onSelectItem={onSelectItem}
      />
    </div>
  );
}
