"use client";
/**
 * Signed-in user's library index (favorite ids + playlists) for instant UI
 * feedback. Mutations are optimistic and roll back on failure.
 */
import { create } from "zustand";
import { mutate } from "swr";
import { api } from "@/lib/fetcher";
import { trackPayload } from "@/lib/track";
import { useUI, toast } from "@/store/ui";

const KEY = { track: "tracks", album: "albums", artist: "artists" };

const revalidate = (prefix) => mutate((k) => typeof k === "string" && k.startsWith(prefix), undefined, { revalidate: true });

function payload(type, item) {
  if (type === "track") return trackPayload(item);
  if (type === "album")
    return {
      id: item.id,
      title: item.title,
      artist: item.artist ? { id: item.artist.id || null, name: item.artist.name } : null,
      cover: item.cover || null,
      coverSmall: item.coverSmall || null,
    };
  return { id: item.id, name: item.name, picture: item.picture || null, pictureSmall: item.pictureSmall || null };
}

export const useLibrary = create((set, get) => ({
  status: "guest", // "guest" | "loading" | "ready"
  favorites: { tracks: new Set(), albums: new Set(), artists: new Set() },
  playlists: [],

  async load() {
    set({ status: "loading" });
    try {
      const data = await api("/api/me/library");
      set({
        status: "ready",
        favorites: {
          tracks: new Set(data.favoriteTrackIds),
          albums: new Set(data.favoriteAlbumIds),
          artists: new Set(data.favoriteArtistIds),
        },
        playlists: data.playlists,
      });
    } catch (e) {
      set({ status: e.status === 401 ? "guest" : "ready" });
    }
  },

  reset() {
    set({ status: "guest", favorites: { tracks: new Set(), albums: new Set(), artists: new Set() }, playlists: [] });
  },

  isFavorite(type, id) {
    return get().favorites[KEY[type]].has(id);
  },

  requireAuth(reason) {
    if (get().status === "guest") {
      useUI.getState().promptAuth(reason);
      return false;
    }
    return true;
  },

  async toggleFavorite(type, item) {
    if (!get().requireAuth(type === "artist" ? "Sign in to follow artists." : "Sign in to save music to your favorites.")) return;
    const key = KEY[type];
    const was = get().favorites[key].has(item.id);
    const apply = (on) =>
      set((s) => {
        const next = new Set(s.favorites[key]);
        if (on) next.add(item.id);
        else next.delete(item.id);
        return { favorites: { ...s.favorites, [key]: next } };
      });
    apply(!was);
    try {
      if (was) await api(`/api/favorites/${encodeURIComponent(item.id)}?type=${type}`, { method: "DELETE" });
      else await api("/api/favorites", { method: "POST", body: { type, item: payload(type, item) } });
      const label = type === "artist" ? (was ? "Unfollowed" : "Following") : was ? "Removed from Favorites" : "Added to Favorites";
      toast(type === "artist" ? `${label} ${item.name}` : label, { type: "success" });
      revalidate("/api/favorites");
      if (!was) revalidate("/api/music/recommendations");
    } catch (e) {
      if (!(was && e.status === 404)) {
        apply(was);
        toast(e.message, { type: "error" });
      }
    }
  },

  async refreshPlaylists() {
    if (get().status === "guest") return;
    try {
      const data = await api("/api/playlists?limit=100");
      set({ playlists: data.items });
    } catch {
      /* keep stale */
    }
  },

  async createPlaylist({ name, description, tracks = [] }) {
    if (!get().requireAuth("Sign in to create playlists.")) return null;
    try {
      const { playlist } = await api("/api/playlists", {
        method: "POST",
        body: { name, description: description || undefined, tracks: tracks.map(trackPayload) },
      });
      set((s) => ({ playlists: [playlist, ...s.playlists] }));
      revalidate("/api/playlists");
      toast(`Created “${playlist.name}”`, { type: "success" });
      return playlist;
    } catch (e) {
      toast(e.message, { type: "error" });
      return null;
    }
  },

  async addToPlaylist(playlistId, tracks) {
    if (!get().requireAuth("Sign in to add songs to playlists.")) return;
    const list = Array.isArray(tracks) ? tracks : [tracks];
    try {
      const res = await api(`/api/playlists/${playlistId}/tracks`, { method: "POST", body: { tracks: list.map(trackPayload) } });
      const name = get().playlists.find((p) => p.id === playlistId)?.name || "playlist";
      if (res.added === 0) toast(`Already in “${name}”`);
      else toast(`Added ${res.added === 1 ? "to" : `${res.added} songs to`} “${name}”`, { type: "success" });
      revalidate(`/api/playlists`);
      get().refreshPlaylists();
    } catch (e) {
      toast(e.message, { type: "error" });
    }
  },
}));
