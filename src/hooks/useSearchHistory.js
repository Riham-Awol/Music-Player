"use client";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "@/lib/fetcher";

const useLocalSearches = create(
  persist(
    (set) => ({
      items: [],
      add: (q) => set((s) => ({ items: [q, ...s.items.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 15) })),
      remove: (q) => set((s) => ({ items: s.items.filter((x) => x !== q) })),
      clear: () => set({ items: [] }),
    }),
    { name: "melody-searches" }
  )
);

/** Search history: stored in the account when signed in, on this device otherwise. */
export function useSearchHistory() {
  const { status } = useSession();
  const authed = status === "authenticated";
  const remote = useSWR(authed ? "/api/search-history" : null);
  const local = useLocalSearches();

  if (authed) {
    return {
      items: (remote.data?.items || []).map((i) => ({ id: i.id, query: i.query })),
      add: async (q) => {
        await api("/api/search-history", { method: "POST", body: { query: q } }).catch(() => {});
        remote.mutate();
      },
      remove: async (item) => {
        remote.mutate((d) => d && { items: d.items.filter((x) => x.id !== item.id) }, false);
        await api(`/api/search-history?id=${item.id}`, { method: "DELETE" }).catch(() => {});
      },
      clear: async () => {
        remote.mutate({ items: [] }, false);
        await api("/api/search-history", { method: "DELETE" }).catch(() => {});
      },
    };
  }
  return {
    items: local.items.map((q) => ({ id: q, query: q })),
    add: (q) => local.add(q),
    remove: (item) => local.remove(item.query),
    clear: () => local.clear(),
  };
}
