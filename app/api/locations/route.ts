import { NextResponse } from "next/server";
import { fetchAllLocations, SquareApiError, SquareConfigError } from "@/lib/square-client";
import type { ApiErrorBody, LocationsResponse } from "@/lib/types";

// Route handlers run server-side only, so this is the one place the Square
// access token is ever read. The client only ever talks to this endpoint.
export async function GET() {
  try {
    const locations = await fetchAllLocations();
    return NextResponse.json<LocationsResponse>({ locations });
  } catch (err) {
    return handleError(err);
  }
}

function handleError(err: unknown) {
  if (err instanceof SquareConfigError) {
    return NextResponse.json<ApiErrorBody>({ error: "server_misconfigured", detail: err.message }, { status: 500 });
  }
  if (err instanceof SquareApiError) {
    // 429s and 5xx from Square bubble up with their real status so the
    // client can decide whether to retry.
    return NextResponse.json<ApiErrorBody>({ error: "square_api_error", detail: err.message }, { status: err.status >= 400 && err.status < 600 ? err.status : 502 });
  }
  console.error("Unexpected error in /api/locations", err);
  return NextResponse.json<ApiErrorBody>({ error: "unknown_error" }, { status: 500 });
}
