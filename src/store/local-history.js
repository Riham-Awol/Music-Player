"use client";
/** Guest listening history, kept on this device only (signed-in users use the database). */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { trackPayload } from "@/lib/track";

export const useLocalHistory = create(
  persist(
    (set) => ({
      items: [],
      record(track) {
        set((s) => {
          const last = s.items[0];
          if (last && last.track.id === track.id && Date.now() - new Date(last.playedAt).getTime() < 60_000) return s;
          return { items: [{ track: trackPayload(track), playedAt: new Date().toISOString() }, ...s.items].slice(0, 100) };
        });
      },
      clear: () => set({ items: [] }),
    }),
    { name: "melody-history" }
  )
);
