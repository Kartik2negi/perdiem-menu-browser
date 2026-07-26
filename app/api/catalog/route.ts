import { NextResponse } from "next/server";
import { buildCatalog } from "@/lib/catalog-utils";
import { fetchAllCatalogObjects, fetchAllLocations, SquareApiError, SquareConfigError } from "@/lib/square-client";
import type { ApiErrorBody, CatalogResponse } from "@/lib/types";

export async function GET() {
  try {
    // We need every location id (not just the selected one) to correctly
    // resolve `present_at_all_locations` items: "everywhere except X" can
    // only be answered by knowing the full location set.
    const [locations, objects] = await Promise.all([fetchAllLocations(), fetchAllCatalogObjects()]);
    const catalog = buildCatalog(
      objects,
      locations.map((l) => l.id)
    );
    return NextResponse.json<CatalogResponse>(catalog);
  } catch (err) {
    return handleError(err);
  }
}

function handleError(err: unknown) {
  if (err instanceof SquareConfigError) {
    return NextResponse.json<ApiErrorBody>({ error: "server_misconfigured", detail: err.message }, { status: 500 });
  }
  if (err instanceof SquareApiError) {
    return NextResponse.json<ApiErrorBody>(
      { error: "square_api_error", detail: err.message },
      { status: err.status >= 400 && err.status < 600 ? err.status : 502 }
    );
  }
  console.error("Unexpected error in /api/catalog", err);
  return NextResponse.json<ApiErrorBody>({ error: "unknown_error" }, { status: 500 });
}
