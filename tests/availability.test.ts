import { describe, expect, it } from "vitest";
import { isAvailableNow, parseAvailability } from "../lib/availability";
import { resolveLocationIds } from "../lib/catalog-utils";
import type { SquareItem } from "../lib/types";

describe("parseAvailability", () => {
  it("returns undefined when there are no relevant custom attributes", () => {
    expect(parseAvailability(undefined)).toBeUndefined();
    expect(parseAvailability({})).toBeUndefined();
  });

  it("parses days and a time window from custom attribute values", () => {
    const result = parseAvailability({
      def1: { custom_attribute_definition_id: "def1", name: "available_days", string_value: "sat, sun" },
      def2: { custom_attribute_definition_id: "def2", name: "available_time_window", string_value: "07:00-11:00" },
    });
    expect(result).toEqual({ days: ["sat", "sun"], startTime: "07:00", endTime: "11:00" });
  });

  it("ignores malformed time windows rather than throwing", () => {
    const result = parseAvailability({
      def1: { custom_attribute_definition_id: "def1", name: "available_time_window", string_value: "not-a-time" },
    });
    expect(result?.startTime).toBeUndefined();
  });
});

describe("isAvailableNow", () => {
  it("is always available when there is no availability window", () => {
    expect(isAvailableNow(undefined, "America/New_York")).toBe(true);
  });

  it("respects a same-day time window", () => {
    // 2026-07-23 is a Thursday. 09:00 UTC in New York (UTC-4 in July) is 05:00 local.
    const window = { startTime: "07:00", endTime: "11:00" };
    const insideWindow = new Date("2026-07-23T13:00:00Z"); // 09:00 local
    const outsideWindow = new Date("2026-07-23T05:00:00Z"); // 01:00 local

    expect(isAvailableNow(window, "America/New_York", insideWindow)).toBe(true);
    expect(isAvailableNow(window, "America/New_York", outsideWindow)).toBe(false);
  });

  it("respects a day-of-week restriction", () => {
    const window = { days: ["sat", "sun"] };
    const thursday = new Date("2026-07-23T18:00:00Z");
    const saturday = new Date("2026-07-25T18:00:00Z");

    expect(isAvailableNow(window, "UTC", thursday)).toBe(false);
    expect(isAvailableNow(window, "UTC", saturday)).toBe(true);
  });

  it("handles an overnight window that wraps past midnight", () => {
    const window = { startTime: "22:00", endTime: "02:00" };
    const lateNight = new Date("2026-07-23T23:30:00Z"); // 23:30 UTC
    const midday = new Date("2026-07-23T12:00:00Z");

    expect(isAvailableNow(window, "UTC", lateNight)).toBe(true);
    expect(isAvailableNow(window, "UTC", midday)).toBe(false);
  });
});

describe("resolveLocationIds", () => {
  const allLocationIds = ["loc_a", "loc_b", "loc_c"];

  function baseItem(overrides: Partial<SquareItem>): SquareItem {
    return {
      id: "item_1",
      present_at_all_locations: true,
      item_data: { name: "Test Item" },
      ...overrides,
    };
  }

  it("resolves to every location when present_at_all_locations is true with no exceptions", () => {
    const item = baseItem({ present_at_all_locations: true });
    expect(resolveLocationIds(item, allLocationIds)).toEqual(allLocationIds);
  });

  it("excludes explicit absences when present everywhere", () => {
    const item = baseItem({ present_at_all_locations: true, absent_at_location_ids: ["loc_b"] });
    expect(resolveLocationIds(item, allLocationIds)).toEqual(["loc_a", "loc_c"]);
  });

  it("only includes explicit inclusions when not present everywhere", () => {
    const item = baseItem({ present_at_all_locations: false, present_at_location_ids: ["loc_c"] });
    expect(resolveLocationIds(item, allLocationIds)).toEqual(["loc_c"]);
  });

  it("returns an empty list when not present everywhere and no inclusions are given", () => {
    const item = baseItem({ present_at_all_locations: false });
    expect(resolveLocationIds(item, allLocationIds)).toEqual([]);
  });
});
