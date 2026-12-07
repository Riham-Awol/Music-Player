/**
 * Deezer public API (https://developers.deezer.com/api).
 * Used for search, charts, artists, albums, playlists, genres and 30-second
 * previews. Preview URLs are signed and expire, so they are never persisted.
 */
import { cached } from "@/lib/cache";
import { fetchJson, ProviderError } from "@/lib/http";
import { makeId } from "@/lib/ids";

const BASE = "https://api.deezer.com";
const PROVIDER = "deezer";

async function dz(path, ttl = 600) {
  return cached(`dz:${path}`, ttl, async () => {
    const data = await fetchJson(`${BASE}${path}`, { provider: PROVIDER });
    if (data && data.error) {
      // Deezer reports errors with HTTP 200 and an `error` object.
      const code = data.error.code;
      if (code === 800) return null; // "no data"
      throw new ProviderError(PROVIDER, data.error.message || "API error", {
        status: code === 4 ? 429 : 502,
        retryable: code === 4 || code === 700,
      });
    }
    return data;
  });
}

// ---------- normalizers ----------
export function normalizeArtist(a) {
  if (!a) return null;
  return {
    id: makeId(PROVIDER, a.id),
    provider: PROVIDER,
    name: a.name,
    picture: a.picture_xl || a.picture_big || a.picture_medium || null,
    pictureSmall: a.picture_medium || a.picture_small || null,
    fans: a.nb_fan ?? null,
    albumCount: a.nb_album ?? null,
    link: a.link || null,
  };
}

export function normalizeAlbum(al, fallbackArtist) {
  if (!al) return null;
  const artist = al.artist || fallbackArtist;
  return {
    id: makeId(PROVIDER, al.id),
    provider: PROVIDER,
    title: al.title,
    artist: artist ? { id: makeId(PROVIDER, artist.id), name: artist.name } : null,
    cover: al.cover_xl || al.cover_big || al.cover_medium || null,
    coverSmall: al.cover_medium || al.cover_small || null,
    releaseDate: al.release_date || null,
    trackCount: al.nb_tracks ?? null,
    type: al.record_type || "album",
    explicit: !!al.explicit_lyrics,
    genres: (al.genres?.data || []).map((g) => ({ id: g.id, name: g.name })),
    duration: al.duration ?? null,
    label: al.label || null,
    link: al.link || null,
  };
}

export function normalizeTrack(t, albumCtx) {
  if (!t) return null;
  const album = t.album || albumCtx;
  return {
    id: makeId(PROVIDER, t.id),
    provider: PROVIDER,
    title: t.title,
    artist: t.artist ? { id: makeId(PROVIDER, t.artist.id), name: t.artist.name } : null,
    album: album
      ? {
          id: makeId(PROVIDER, album.id),
          title: album.title,
          cover: album.cover_xl || album.cover_big || album.cover_medium || album.cover || null,
          coverSmall: album.cover_medium || album.cover_small || album.coverSmall || null,
        }
      : null,
    duration: t.duration ?? 0,
    // Only expose a preview when Deezer actually returned one and the track is readable.
    previewUrl: t.preview && t.readable !== false ? t.preview : null,
    explicit: !!t.explicit_lyrics,
    isrc: t.isrc || null,
    rank: t.rank ?? null,
    trackNumber: t.track_position ?? null,
    diskNumber: t.disk_number ?? null,
    releaseDate: t.release_date || null,
    link: t.link || null,
  };
}

export function normalizePlaylist(p) {
  if (!p) return null;
  return {
    id: makeId(PROVIDER, p.id),
    provider: PROVIDER,
    title: p.title,
    description: p.description || "",
    cover: p.picture_xl || p.picture_big || p.picture_medium || null,
    coverSmall: p.picture_medium || p.picture_small || null,
    trackCount: p.nb_tracks ?? null,
    fans: p.fans ?? null,
    creator: p.user?.name || p.creator?.name || null,
    duration: p.duration ?? null,
    link: p.link || null,
  };
}

const list = (d, fn) => (d?.data || []).map((x) => fn(x)).filter(Boolean);

// ---------- API ----------
export async function search(q, type = "track", { limit = 20, index = 0 } = {}) {
  const path = type === "track" ? "/search" : `/search/${type}`;
  const data = await dz(`${path}?q=${encodeURIComponent(q)}&limit=${limit}&index=${index}`, 300);
  const fn = { track: normalizeTrack, artist: normalizeArtist, album: normalizeAlbum, playlist: normalizePlaylist }[type];
  return { items: list(data, fn), total: data?.total ?? 0, hasMore: !!data?.next };
}

export async function getChart(genreId = 0, limit = 20) {
  const data = await dz(`/chart/${genreId}?limit=${limit}`, 900);
  if (!data) return null;
  return {
    tracks: list(data.tracks, normalizeTrack),
    albums: list(data.albums, normalizeAlbum),
    artists: list(data.artists, normalizeArtist),
    playlists: list(data.playlists, normalizePlaylist),
  };
}

export async function getNewReleases(genreId = 0, limit = 20) {
  // Editorial "selection" carries recent releases; "releases" is a fallback.
  let data = await dz(`/editorial/${genreId}/selection?limit=${limit}`, 1800);
  if (!data?.data?.length) data = await dz(`/editorial/${genreId}/releases?limit=${limit}`, 1800);
  return list(data, normalizeAlbum);
}

export async function getGenres() {
  const data = await dz(`/genre`, 86400);
  return (data?.data || [])
    .filter((g) => g.id !== 0)
    .map((g) => ({ id: g.id, name: g.name, picture: g.picture_big || g.picture_medium || null }));
}

export async function getGenre(id) {
  const [genre, artists] = await Promise.all([dz(`/genre/${id}`, 86400), dz(`/genre/${id}/artists`, 3600)]);
  if (!genre) return null;
  return {
    id: genre.id,
    name: genre.name,
    picture: genre.picture_xl || genre.picture_big || null,
    artists: list(artists, normalizeArtist),
  };
}

export async function getTrack(id) {
  // Short TTL: the preview URL inside is signed and expires.
  const data = await dz(`/track/${id}`, 600);
  return data ? normalizeTrack(data) : null;
}

export async function getAlbum(id) {
  const data = await dz(`/album/${id}`, 3600);
  if (!data) return null;
  const album = normalizeAlbum(data);
  album.tracks = list(data.tracks, (t) => normalizeTrack(t, data));
  album.fans = data.fans ?? null;
  return album;
}

export async function getArtist(id) {
  const data = await dz(`/artist/${id}`, 3600);
  return data ? normalizeArtist(data) : null;
}

export async function getArtistTopTracks(id, limit = 10) {
  const data = await dz(`/artist/${id}/top?limit=${limit}`, 1800);
  return list(data, normalizeTrack);
}

export async function getArtistAlbums(id, limit = 50) {
  const data = await dz(`/artist/${id}/albums?limit=${limit}`, 3600);
  return list(data, (a) => normalizeAlbum(a));
}

export async function getRelatedArtists(id, limit = 12) {
  const data = await dz(`/artist/${id}/related?limit=${limit}`, 3600);
  return list(data, normalizeArtist);
}

export async function getPlaylist(id) {
  const data = await dz(`/playlist/${id}`, 1800);
  if (!data) return null;
  const pl = normalizePlaylist(data);
  pl.tracks = list(data.tracks, normalizeTrack);
  return pl;
}

/** Find the Deezer artist that best matches a name (used to bridge iTunes → Deezer). */
export async function findArtistByName(name) {
  if (!name) return null;
  const { items } = await search(name, "artist", { limit: 5 });
  const target = name.trim().toLowerCase();
  return items.find((a) => a.name.toLowerCase() === target) || items[0] || null;
}
