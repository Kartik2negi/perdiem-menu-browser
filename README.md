# Per Diem Menu Browser

A multi-location menu browser built on Square's Catalog & Locations APIs, per the
Per Diem full-stack take-home. Next.js 14 (App Router) + TypeScript, thin Node
backend via route handlers, no database.

## Quick start

```bash
npm install
cp .env.example .env   # fill in your Square sandbox token — see below
npm run dev             # http://localhost:3000
npm test                 # vitest unit tests for the tricky business logic
```

## Setting up a Square sandbox + seed data

1. Create a free account at https://developer.squareup.com and create an application.
2. In the app dashboard, switch to the **Sandbox** tab and copy the **Sandbox Access Token**
   into `.env` as `SQUARE_ACCESS_TOKEN`. Leave `SQUARE_ENVIRONMENT_URL` pointed at
   `https://connect.squareupsandbox.com`.
3. Under **Locations**, Square gives every sandbox app a default test location for free.
   Create a second one from the dashboard so you can exercise the location filter
   (aim for 2 locations, in different timezones if you want to sanity-check the
   day-part logic across zones).
4. Seed the catalog. The fastest path is the [Catalog Batch Upsert
   endpoint](https://developer.squareup.com/reference/square/catalog-api/batch-upsert-catalog-objects)
   called once from `curl`/Postman/a scratch script — create 3–4 `CATEGORY` objects,
   6–10 `ITEM` objects (each with one priced `ITEM_VARIATION`), and:
   - At least one item with `present_at_all_locations: false` and
     `present_at_location_ids` set to only one location, to exercise the location filter.
   - At least one `MODIFIER_LIST` (e.g. "Size" or "Add-ons") attached to an item via
     `modifier_list_info`, to exercise the modifiers bonus.
5. For the **time-of-day/day-of-week bonus**, create two `CUSTOM_ATTRIBUTE_DEFINITION`
   objects of type `STRING`, named exactly `available_days` and `available_time_window`,
   then set `custom_attribute_values` on an item, e.g.:
   ```json
   {
     "available_days": { "string_value": "sat,sun" },
     "available_time_window": { "string_value": "08:00-12:00" }
   }
   ```
   See "Availability" below for why this shape was chosen.

No production Square data is touched — every request goes through
`connect.squareupsandbox.com`.

## Architecture

```
app/
  api/locations/route.ts   Server-side proxy -> Square Locations API
  api/catalog/route.ts     Server-side proxy -> Square Catalog API, flattened
  page.tsx                 Client page: location/category/search state, layout
lib/
  square-client.ts          server-only fetch wrapper (token never reaches the client)
  catalog-utils.ts           flattens Square's relational object graph -> MenuItem[]
  availability.ts            day-part availability parsing + "is it available now"
  money.ts                    cents -> formatted currency string
  types.ts                    Square wire types + our normalized MenuItem/MenuCategory
components/                 Presentational + a few client components (modal, cart)
context/CartContext.tsx      in-memory cart (no payment integration, per spec)
hooks/useMenuData.ts          loading/error/ready state machine for the two fetches
tests/availability.test.ts   unit tests for the two trickiest pieces of logic
```

**Backend boundary.** All Square calls happen in `lib/square-client.ts`, which is
marked `import "server-only"` — importing it from a client component is a build
error, not just a code-review nit. The client only ever calls `/api/locations` and
`/api/catalog`, and the Square access token lives in `.env`, read only inside route
handlers.

**Why flatten on the server instead of shipping raw Square objects to the client?**
Square's Catalog API returns a flat array of typed objects (`ITEM`, `CATEGORY`,
`IMAGE`, `MODIFIER_LIST`, ...) that reference each other by id — the client would
otherwise have to re-implement the same joins as the server, twice, in two
languages effectively. `lib/catalog-utils.ts` does that stitching once, server-side,
and hands the client a flat `MenuItem[]` with `imageUrl`, `priceCents`,
`modifierLists`, and `locationIds` already resolved.

**Location filtering (requirement #3).** Square expresses presence three ways —
`present_at_all_locations` plus `absent_at_location_ids` as exceptions, or the
inverse via `present_at_location_ids`. `resolveLocationIds()` (lib/catalog-utils.ts,
covered by tests) resolves this once into a flat `locationIds: string[]` per item,
so the client's filter is just `item.locationIds.includes(selectedLocationId)`.
This required fetching *all* locations up front, even though only one is selected
at a time — otherwise "everywhere except location X" can't be evaluated correctly.

## Availability (the bonus we prioritized)

Square's Catalog API has **no native field for "this item is only orderable
Sat–Sun 8–noon."** That kind of day-part scheduling exists in Square Online's
site-availability rules and in POS "Item availability" settings, but neither is
exposed through the public Catalog or Locations APIs as of this writing. Rather
than fake a hardcoded rule, we use a real, supported Square primitive: **Custom
Attribute Definitions** on `ITEM` objects.

Two string custom attributes drive it:
- `available_days` — comma-separated 3-letter days (`"sat,sun"`); omitted = every day.
- `available_time_window` — `"HH:mm-HH:mm"` in the location's local time; omitted = all day.
  An overnight window like `"22:00-02:00"` is supported for happy-hour-style cases.

`lib/availability.ts` parses these off `item_data.custom_attribute_values` and
evaluates them against the **selected location's IANA timezone** (`Location.timezone`
from the Locations API) using `Intl.DateTimeFormat`, so a breakfast item is
computed correctly in each location's own local time rather than the server's.
Out-of-window items are shown but visually disabled (`ItemCard`, greyed out with a
"Not available now" badge) rather than hidden outright — a guest browsing at 6am
can still see the lunch menu is coming, which felt like better product judgment
than making items disappear with no explanation.

**Trade-off:** this only works if custom attributes are hand-seeded (see setup
above) — it's not something Square inherently knows for arbitrary sandbox data. A
merchant could still manage it from the Square dashboard's custom attribute UI
without touching code, which is what makes this feel like a reasonable
approximation of a real feature rather than a one-off hack.

## Other bonuses implemented

- **Search** — client-side substring match over name + description within the
  current location/category filter (`app/page.tsx`). Fine at this scale; would move
  server-side (or to a search index) if catalogs grew past a few hundred items.
- **Modifiers** — `ItemDetailModal` renders each item's enabled `MODIFIER_LIST`s as
  radio groups (single-select) or checkboxes (multi-select), matching
  `selection_type` from Square.
- **Cart** — `context/CartContext.tsx`, in-memory only, no payment integration.
  Distinct modifier selections on the same item are tracked as separate cart lines
  (`itemId::sortedModifierIds` key) so "burger, no cheese" and "burger, extra
  cheese" don't silently merge into one line with the wrong price.

Not implemented, deliberately, to keep the above solid rather than spreading thin:
out-of-stock via the Inventory API, and offline caching.

## Error, loading, and empty states

- **Loading**: a labeled spinner (`LoadingView`), not a bare one — it says what
  it's waiting on.
- **Error**: `/api/locations` and `/api/catalog` distinguish a misconfigured server
  (missing token) from a real Square API error (rate limit, 5xx) and forward
  Square's actual status code where sensible; the UI surfaces the message with a
  working **Retry** button (`useMenuData().retry`) rather than requiring a page reload.
- **Empty**: "no items match" (filters too narrow) is shown distinctly from "no
  locations on this sandbox account" — different problems, different messages.

## A note on the Next.js version

This project pins `next@14.2.35` — the final patched release of the 14.x line,
which closes the December 2025 RSC-related CVEs. The 14.x line itself is EOL
(superseded by 15.x/16.x); I stayed on 14 for this challenge because the code
uses none of 14→15's breaking changes, but a production deployment should move
to a currently-supported major (15.x or 16.x) rather than staying on an EOL line.

## Security notes

- Square token only ever read server-side (`server-only` import guard); never sent
  to the client or embedded in any bundle.
- `.env` is gitignored; `.env.example` documents the shape without real secrets.
- `next.config.js` restricts `next/image` remote patterns to Square's known image
  hosts instead of allowing arbitrary remote URLs — a small SSRF-adjacent hardening
  step since image URLs originate from Square's catalog data.
- Route handlers don't accept any client-supplied input that reaches Square's URL
  or query construction, so there's no user-controlled string flowing into an
  outbound request (no SSRF surface via this app).

## What I'd build next given another week

1. **Real Square Menus/availability API, if/when it's GA** — swap
   `lib/availability.ts`'s custom-attribute approach for whatever first-class
   scheduling primitive Square ships, without touching the calling code (the
   `AvailabilityWindow` abstraction was chosen specifically so this swap stays local).
2. **Inventory bonus** — `GET /v2/inventory/counts` batched by location, surfaced as
   a "sold out" badge next to the existing "not available now" one.
3. **Offline/cache bonus** — cache the last-successful `/api/catalog` response
   (e.g. via a service worker or a simple `stale-while-revalidate` layer) so the
   menu still renders briefly on a flaky connection.
4. **Pagination/virtualization** — fine at 6–10 items; would matter at real catalog scale.
5. **A couple of integration tests** against the route handlers with a mocked
   Square fetch, on top of the current unit tests for the pure logic.
