"use client";

import { useCallback, useEffect, useState } from "react";
import type { ApiErrorBody, CatalogResponse, SquareLocation } from "@/lib/types";

type MenuDataState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; locations: SquareLocation[]; catalog: CatalogResponse };

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) {
    const err = body as ApiErrorBody;
    throw new Error(err.detail ?? err.error ?? `Request to ${url} failed`);
  }
  return body as T;
}

export function useMenuData(): MenuDataState & { retry: () => void } {
  const [state, setState] = useState<MenuDataState>({ status: "loading" });
  // Bumping this re-runs the effect below, giving the error state's
  // "Try again" button a real retry instead of a full remount hack.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState({ status: "loading" });
      try {
        // Fire both requests in parallel — they're independent, and this
        // roughly halves time-to-first-render versus sequential awaits.
        const [locationsRes, catalog] = await Promise.all([
          getJson<{ locations: SquareLocation[] }>("/api/locations"),
          getJson<CatalogResponse>("/api/catalog"),
        ]);
        if (cancelled) return;
        setState({ status: "ready", locations: locationsRes.locations, catalog });
      } catch (err) {
        if (cancelled) return;
        setState({ status: "error", message: err instanceof Error ? err.message : "Something went wrong." });
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return { ...state, retry };
}
