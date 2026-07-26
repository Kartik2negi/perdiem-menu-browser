// ---------------------------------------------------------------------------
// Raw Square API shapes (only the fields we actually use — Square's real
// payloads have far more fields, but typing "the whole API" invites `any`
// creep, so we model a narrow, honest subset and widen it if we need more).
// ---------------------------------------------------------------------------

export interface SquareMoney {
  amount: number; // smallest currency unit (cents for USD)
  currency: string; // ISO 4217, e.g. "USD"
}

export interface SquareLocation {
  id: string;
  name: string;
  timezone: string; // IANA tz, e.g. "America/Los_Angeles" — required for day-part logic
  status: "ACTIVE" | "INACTIVE";
  address?: {
    address_line_1?: string;
    locality?: string;
    administrative_district_level_1?: string;
  };
}

export interface SquareCustomAttributeValue {
  name?: string;
  string_value?: string;
  custom_attribute_definition_id: string;
}

export interface SquareItemVariation {
  id: string;
  item_variation_data: {
    name: string;
    price_money?: SquareMoney;
  };
}

export interface SquareModifierListInfo {
  modifier_list_id: string;
  enabled: boolean;
}

export interface SquareModifier {
  id: string;
  modifier_data: {
    name: string;
    price_money?: SquareMoney;
  };
}

export interface SquareModifierList {
  id: string;
  modifier_list_data: {
    name: string;
    modifiers?: SquareModifier[];
    selection_type?: "SINGLE" | "MULTIPLE";
  };
}

export interface SquareCategory {
  id: string;
  category_data: {
    name: string;
  };
}

export interface SquareImage {
  id: string;
  image_data: {
    url: string;
  };
}

export interface SquareItem {
  id: string;
  present_at_all_locations: boolean;
  present_at_location_ids?: string[];
  absent_at_location_ids?: string[];
  item_data: {
    name: string;
    description?: string;
    categories?: { id: string }[];
    variations?: SquareItemVariation[];
    image_ids?: string[];
    modifier_list_info?: SquareModifierListInfo[];
    // Keyed by custom_attribute_definition_id. This is how we model
    // day-part / time-of-day availability — see lib/availability.ts.
    custom_attribute_values?: Record<string, SquareCustomAttributeValue>;
  };
}

interface SquareCatalogObjectBase {
  /** Square soft-deletes catalog objects rather than removing them from list responses. */
  is_deleted?: boolean;
}

export type SquareCatalogObject = SquareCatalogObjectBase &
  (
    | ({ type: "ITEM" } & SquareItem)
    | ({ type: "CATEGORY" } & SquareCategory)
    | ({ type: "IMAGE" } & SquareImage)
    | ({ type: "MODIFIER_LIST" } & SquareModifierList)
    | { type: "CUSTOM_ATTRIBUTE_DEFINITION"; id: string }
  );

// ---------------------------------------------------------------------------
// Normalized shapes our frontend actually renders. The API routes do the
// work of flattening Square's relational object graph into this so
// components never have to know about Square's wire format.
// ---------------------------------------------------------------------------

export interface AvailabilityWindow {
  /** Lowercase 3-letter days, e.g. ["mon","tue"]. Empty/undefined = every day. */
  days?: string[];
  /** "HH:mm" 24h, in the location's local time. */
  startTime?: string;
  endTime?: string;
}

export interface MenuModifier {
  id: string;
  name: string;
  priceCents: number;
  currency: string;
}

export interface MenuModifierList {
  id: string;
  name: string;
  selectionType: "SINGLE" | "MULTIPLE";
  modifiers: MenuModifier[];
}

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  categoryIds: string[];
  priceCents: number;
  currency: string;
  variationId: string;
  modifierLists: MenuModifierList[];
  availability?: AvailabilityWindow;
  /** Precomputed per-location presence, so the client never re-derives Square's rules. */
  locationIds: string[];
}

export interface MenuCategory {
  id: string;
  name: string;
}

export interface CatalogResponse {
  categories: MenuCategory[];
  items: MenuItem[];
}

export interface LocationsResponse {
  locations: SquareLocation[];
}

export interface ApiErrorBody {
  error: string;
  detail?: string;
}
