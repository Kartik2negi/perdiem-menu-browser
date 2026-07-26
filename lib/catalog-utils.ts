import { parseAvailability } from "./availability";
import type {
  CatalogResponse,
  MenuCategory,
  MenuItem,
  MenuModifierList,
  SquareCatalogObject,
  SquareImage,
  SquareItem,
  SquareModifierList,
} from "./types";

/**
 * Square expresses "where is this sellable" three ways per item:
 *  - present_at_all_locations: true  -> everywhere, MINUS...
 *  - absent_at_location_ids: [...]   -> ...these explicit exceptions
 *  - present_at_all_locations: false -> nowhere, EXCEPT...
 *  - present_at_location_ids: [...]  -> ...these explicit inclusions
 *
 * We resolve this once on the server into a flat `locationIds: string[]`
 * so the client just does `locationIds.includes(selectedLocationId)`.
 */
export function resolveLocationIds(item: SquareItem, allLocationIds: string[]): string[] {
  if (item.present_at_all_locations) {
    const absent = new Set(item.absent_at_location_ids ?? []);
    return allLocationIds.filter((id) => !absent.has(id));
  }
  return item.present_at_location_ids ?? [];
}

export function buildCatalog(objects: SquareCatalogObject[], allLocationIds: string[]): CatalogResponse {
  const categoriesById = new Map<string, MenuCategory>();
  const imagesById = new Map<string, SquareImage>();
  const modifierListsById = new Map<string, SquareModifierList>();
  const items: SquareItem[] = [];

  // First pass: bucket by type. Square returns objects in one flat array
  // and expects the caller to stitch relationships back together by id.
  for (const obj of objects) {
    if (obj.is_deleted) continue;
    switch (obj.type) {
      case "CATEGORY":
        categoriesById.set(obj.id, { id: obj.id, name: obj.category_data.name });
        break;
      case "IMAGE":
        imagesById.set(obj.id, obj);
        break;
      case "MODIFIER_LIST":
        modifierListsById.set(obj.id, obj);
        break;
      case "ITEM":
        items.push(obj);
        break;
      default:
        break; // CUSTOM_ATTRIBUTE_DEFINITION etc. — not rendered directly
    }
  }

  const menuItems: MenuItem[] = [];

  for (const item of items) {
    const variation = item.item_data.variations?.[0];
    const price = variation?.item_variation_data.price_money;

    // Items need at least one priced variation to be sellable; skip anything
    // else rather than showing a broken "$NaN" row (a real empty/error case
    // Square will actually hand you: partial catalog data, in-progress items).
    if (!variation || !price) continue;

    const modifierLists: MenuModifierList[] = (item.item_data.modifier_list_info ?? [])
      .filter((info) => info.enabled)
      .map((info) => modifierListsById.get(info.modifier_list_id))
      .filter((ml): ml is SquareModifierList => !!ml)
      .map((ml) => ({
        id: ml.id,
        name: ml.modifier_list_data.name,
        selectionType: ml.modifier_list_data.selection_type ?? "SINGLE",
        modifiers: (ml.modifier_list_data.modifiers ?? []).map((m) => ({
          id: m.id,
          name: m.modifier_data.name,
          priceCents: m.modifier_data.price_money?.amount ?? 0,
          currency: m.modifier_data.price_money?.currency ?? price.currency,
        })),
      }));

    const imageId = item.item_data.image_ids?.[0];
    const imageUrl = imageId ? imagesById.get(imageId)?.image_data.url : undefined;

    menuItems.push({
      id: item.id,
      name: item.item_data.name,
      description: item.item_data.description,
      imageUrl,
      categoryIds: (item.item_data.categories ?? []).map((c) => c.id),
      priceCents: price.amount,
      currency: price.currency,
      variationId: variation.id,
      modifierLists,
      availability: parseAvailability(item.item_data.custom_attribute_values),
      locationIds: resolveLocationIds(item, allLocationIds),
    });
  }

  // Only surface categories that actually have at least one sellable item —
  // an empty category in the filter bar is a confusing dead end for a guest.
  const usedCategoryIds = new Set(menuItems.flatMap((i) => i.categoryIds));
  const categories = Array.from(categoriesById.values()).filter((c) => usedCategoryIds.has(c.id));

  return { categories, items: menuItems };
}
