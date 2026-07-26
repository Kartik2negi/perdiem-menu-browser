import type { AvailabilityWindow, SquareCustomAttributeValue } from "./types";

// ---------------------------------------------------------------------------
// WHY THIS APPROACH (documented in more detail in README.md "Availability"):
//
// Square's Catalog API has no first-class "this item is only orderable
// Tue-Fri 7-11am" field. The day-part scheduling Square supports natively
// lives in Square Online site rules / POS "availability" settings, which
// are not exposed through the public Catalog or Locations APIs. Rather than
// fake it with a hardcoded rule or skip the bonus, we model it ourselves
// using Square's real "Custom Attribute Definitions" feature: two
// merchant-defined custom attributes on the ITEM object —
//
//   available_days         e.g. "sat,sun"                (omitted = every day)
//   available_time_window   e.g. "07:00-11:00"            (omitted = all day)
//
// This is a legitimate, supported Square primitive (CatalogCustomAttributeDefinition
// + CatalogCustomAttributeValue), it round-trips through the real API, and a
// merchant/ops person could maintain it from the Square dashboard's custom
// attribute UI without touching code. See README for the seed-data commands.
// ---------------------------------------------------------------------------

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
type DayKey = (typeof DAY_KEYS)[number];

const AVAILABLE_DAYS_ATTR = "available_days";
const AVAILABLE_TIME_ATTR = "available_time_window";

/** Pulls our two custom attributes off an item's custom_attribute_values map. */
export function parseAvailability(
  customAttributeValues: Record<string, SquareCustomAttributeValue> | undefined
): AvailabilityWindow | undefined {
  if (!customAttributeValues) return undefined;

  const values = Object.values(customAttributeValues);
  const daysAttr = values.find((v) => v.name?.toLowerCase() === AVAILABLE_DAYS_ATTR);
  const timeAttr = values.find((v) => v.name?.toLowerCase() === AVAILABLE_TIME_ATTR);

  if (!daysAttr && !timeAttr) return undefined;

  const window: AvailabilityWindow = {};

  if (daysAttr?.string_value) {
    const days = daysAttr.string_value
      .split(",")
      .map((d) => d.trim().toLowerCase())
      .filter((d): d is DayKey => (DAY_KEYS as readonly string[]).includes(d));
    if (days.length > 0) window.days = days;
  }

  if (timeAttr?.string_value) {
    const [start, end] = timeAttr.string_value.split("-").map((s) => s.trim());
    if (isValidTime(start) && isValidTime(end)) {
      window.startTime = start;
      window.endTime = end;
    }
  }

  return window;
}

function isValidTime(value: string | undefined): value is string {
  return !!value && /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

/**
 * Is this item orderable right now, in the given location's local time?
 * `now` is injectable for testing; defaults to the real current instant.
 */
export function isAvailableNow(
  window: AvailabilityWindow | undefined,
  timezone: string,
  now: Date = new Date()
): boolean {
  if (!window || (!window.days && !window.startTime)) return true; // no restriction = always on

  const parts = getLocalDateParts(now, timezone);

  if (window.days && window.days.length > 0 && !window.days.includes(parts.dayKey)) {
    return false;
  }

  if (window.startTime && window.endTime) {
    const nowMinutes = parts.hour * 60 + parts.minute;
    const startMinutes = toMinutes(window.startTime);
    const endMinutes = toMinutes(window.endTime);

    if (startMinutes <= endMinutes) {
      // Normal window, e.g. 07:00-11:00
      if (nowMinutes < startMinutes || nowMinutes >= endMinutes) return false;
    } else {
      // Overnight window, e.g. "happy hour" 22:00-02:00
      if (nowMinutes < startMinutes && nowMinutes >= endMinutes) return false;
    }
  }

  return true;
}

function toMinutes(hhmm: string): number {
  // Callers only ever pass strings already validated by isValidTime(), so
  // this split is guaranteed two numeric parts — but we default defensively
  // rather than assert, in case that invariant ever moves.
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function getLocalDateParts(date: Date, timezone: string): { dayKey: DayKey; hour: number; minute: number } {
  // Intl.DateTimeFormat with a timeZone gives us the location's wall-clock
  // time without pulling in a date library — the one thing we need
  // (weekday + HH:mm in an arbitrary IANA zone) is natively supported.
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const weekday = parts.find((p) => p.type === "weekday")?.value.toLowerCase().slice(0, 3) as DayKey;
  // hour12:false can still emit "24" for midnight in some ICU versions; normalize to 0.
  const hourRaw = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");

  return { dayKey: weekday, hour, minute };
}
