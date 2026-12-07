"use client";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { useSyncExternalStore } from "react";
import { useLocalHistory } from "@/store/local-history";

const noop = () => () => {};

/** Recently played entries — from the database when signed in, otherwise from this device. */
export function useRecent(limit = 50) {
  const { status } = useSession();
  const local = useLocalHistory((s) => s.items);
  // false during SSR/hydration, true afterwards (localStorage is client-only)
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const remote = useSWR(status === "authenticated" ? `/api/history?limit=${limit}` : null);
  if (status === "authenticated") {
    return {
      items: remote.data?.items.map((i) => ({ playedAt: i.playedAt, track: i.track, id: i.historyId })) || [],
      isLoading: remote.isLoading,
      error: remote.error,
      mutate: remote.mutate,
      source: "account",
      total: remote.data?.total,
    };
  }
  return {
    items: hydrated ? local.slice(0, limit).map((i, n) => ({ ...i, id: `${i.track.id}-${n}` })) : [],
    isLoading: status === "loading" || !hydrated,
    error: null,
    source: "device",
  };
}

/** Unique recent tracks (most recent first). */
export function uniqueTracks(items) {
  const seen = new Set();
  return items.filter((i) => !seen.has(i.track.id) && seen.add(i.track.id)).map((i) => i.track);
}
