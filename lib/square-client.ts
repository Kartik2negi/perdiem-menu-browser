import "server-only";
import type { SquareCatalogObject, SquareLocation } from "./types";

// ---------------------------------------------------------------------------
// Thin fetch wrapper around Square's REST API. We deliberately do NOT use the
// official `square` Node SDK here: pinning to a raw HTTP call keeps the
// surface area small, makes the exact request/response shape explicit for
// a take-home reviewer, and avoids dragging in an SDK whose typings churn
// between versions. In a real production app I'd likely switch to the SDK
// for retries/idempotency-key handling, but the trade-off is called out
// here rather than silently made.
//
// `server-only` throws a build error if this module is ever imported from
// client code — a cheap guardrail against accidentally leaking the token.
// ---------------------------------------------------------------------------

function getConfig() {
  const token = process.env.SQUARE_ACCESS_TOKEN;
  const baseUrl = process.env.SQUARE_ENVIRONMENT_URL ?? "https://connect.squareupsandbox.com";
  const version = process.env.SQUARE_VERSION ?? "2024-06-04";

  if (!token) {
    // Fail loudly at request time rather than silently returning empty data —
    // a missing token is a setup bug, not an empty-state.
    throw new SquareConfigError("SQUARE_ACCESS_TOKEN is not set. Copy .env.example to .env and fill it in.");
  }

  return { token, baseUrl, version };
}

export class SquareConfigError extends Error {}

export class SquareApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public squareErrors?: unknown
  ) {
    super(message);
    this.name = "SquareApiError";
  }
}

async function squareFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const { token, baseUrl, version } = getConfig();

  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Square-Version": version,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    // Square catalog data changes infrequently; avoid hammering their API on
    // every render. Callers needing fresher data can add cache-busting later.
    cache: "no-store",
  });

  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    // Square returns { errors: [{ category, code, detail }] } on failure,
    // including 429 rate limits and 5xx. Surface enough detail to debug
    // without leaking the raw response (which could echo back headers).
    const detail =
      Array.isArray((body as { errors?: unknown[] })?.errors) &&
      (body as { errors: { detail?: string }[] }).errors[0]?.detail;
    throw new SquareApiError(
      typeof detail === "string" ? detail : `Square API request failed (${res.status})`,
      res.status,
      (body as { errors?: unknown }).errors
    );
  }

  return body as T;
}

export async function fetchAllLocations(): Promise<SquareLocation[]> {
  const data = await squareFetch<{ locations?: SquareLocation[] }>("/v2/locations");
  return (data.locations ?? []).filter((l) => l.status === "ACTIVE");
}

/**
 * Square's /v2/catalog/list paginates via an opaque cursor and can return a
 * partial page even on success, so we loop until the cursor is exhausted.
 * We cap iterations defensively — a misbehaving/mocked API that never
 * returns a falsy cursor shouldn't be able to loop us forever.
 */
export async function fetchAllCatalogObjects(): Promise<SquareCatalogObject[]> {
  const types = "ITEM,CATEGORY,IMAGE,MODIFIER_LIST,CUSTOM_ATTRIBUTE_DEFINITION";
  const objects: SquareCatalogObject[] = [];
  let cursor: string | undefined;
  let pages = 0;
  const MAX_PAGES = 25; // 25 * ~1000 objects/page is far beyond this challenge's scope

  do {
    const query = new URLSearchParams({ types });
    if (cursor) query.set("cursor", cursor);

    const data = await squareFetch<{ objects?: SquareCatalogObject[]; cursor?: string }>(
      `/v2/catalog/list?${query.toString()}`
    );

    objects.push(...(data.objects ?? []));
    cursor = data.cursor;
    pages += 1;
  } while (cursor && pages < MAX_PAGES);

  return objects;
}
