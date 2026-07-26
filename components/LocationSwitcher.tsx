import type { SquareLocation } from "@/lib/types";

interface Props {
  locations: SquareLocation[];
  selectedLocationId: string;
  onChange: (locationId: string) => void;
}

export function LocationSwitcher({ locations, selectedLocationId, onChange }: Props) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-neutral-700">Location</span>
      <select
        value={selectedLocationId}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
      >
        {locations.map((loc) => (
          <option key={loc.id} value={loc.id}>
            {loc.name}
            {loc.address?.locality ? ` — ${loc.address.locality}` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
