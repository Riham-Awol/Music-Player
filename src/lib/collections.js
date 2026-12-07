"use client";
/** Load the tracks behind a card (album, artist, playlist) so it can be played directly. */
import { api } from "@/lib/fetcher";

export async function loadCollectionTracks(kind, id) {
  if (kind === "album") return (await api(`/api/music/album/${id}`)).album.tracks || [];
  if (kind === "artist") return (await api(`/api/music/artist/${id}`)).topTracks || [];
  if (kind === "playlist") return (await api(`/api/music/playlist/${id}`)).playlist.tracks || [];
  if (kind === "user-playlist") return (await api(`/api/playlists/${id}`)).playlist.tracks || [];
  return [];
}

export function collectionHref(kind, id) {
  return { album: `/album/${id}`, artist: `/artist/${id}`, playlist: `/explore/playlist/${id}`, "user-playlist": `/playlists/${id}` }[kind];
}
