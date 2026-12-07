"use client";
import { create } from "zustand";

let toastId = 0;

export const useUI = create((set, get) => ({
  rightPanel: false,
  nowPlaying: false,
  nowPlayingTab: "lyrics", // "lyrics" | "queue" | "about"
  authPrompt: null, // { reason }
  shortcuts: false,
  playlistPicker: null, // { tracks }
  toasts: [],

  toggleRightPanel: () => set((s) => ({ rightPanel: !s.rightPanel })),
  setRightPanel: (v) => set({ rightPanel: v }),
  openNowPlaying: (tab) => set((s) => ({ nowPlaying: true, nowPlayingTab: tab || s.nowPlayingTab })),
  closeNowPlaying: () => set({ nowPlaying: false }),
  setNowPlayingTab: (t) => set({ nowPlayingTab: t }),
  promptAuth: (reason) => set({ authPrompt: { reason } }),
  closeAuthPrompt: () => set({ authPrompt: null }),
  setShortcuts: (v) => set({ shortcuts: v }),
  openPlaylistPicker: (tracks) => set({ playlistPicker: { tracks: Array.isArray(tracks) ? tracks : [tracks] } }),
  closePlaylistPicker: () => set({ playlistPicker: null }),

  toast(message, { type = "info", duration = 3200, action } = {}) {
    const id = ++toastId;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, type, action }] }));
    setTimeout(() => get().dismissToast(id), duration);
    return id;
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = (...args) => useUI.getState().toast(...args);
