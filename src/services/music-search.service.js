/**
 * Provider-agnostic catalog facade. Routes requests to the right provider by
 * ID prefix, merges multi-provider search results into one normalized shape,
 * de-duplicates them, and falls back to the other provider when one fails.
 */
import * as deezer from "@/services/deezer.service";
import * as itunes from "@/services/itunes.service";
import * as musicbrainz from "@/services/musicbrainz.service";
import { parseId } from "@/lib/ids";

export const SEARCH_TYPES = ["tracks", "artists", "albums", "playlists"];
const SINGULAR = { tracks: "track", artists: "artist", albums: "album", playlists: "playlist" };
const SUPPORT = {
  deezer: ["tracks", "artists", "albums", "playlists"],
  itunes: ["tracks", "artists", "albums"],
};

const key = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/\s*[([].*?[)\]]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");

function dedupe(items, type) {
  const seen = new Set();
  return items.filter((x) => {
    const k =
      type === "tracks"
        ? x.isrc || `${key(x.title)}|${key(x.artist?.name)}`
        : type === "albums"
          ? `${key(x.title)}|${key(x.artist?.name)}`
          : type === "artists"
            ? key(x.name)
            : x.id;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

const contains = (hay, needle) => !needle || key(hay).includes(key(needle));

function applyFilters(items, type, { artist, album, genre }) {
  return items.filter((x) => {
    if (type === "tracks") {
      if (!contains(x.artist?.name, artist)) return false;
      if (!contains(x.album?.title, album)) return false;
      if (genre && !(x.genre && contains(x.genre, genre))) return false;
    } else if (type === "albums") {
      if (!contains(x.artist?.name, artist)) return false;
      if (!contains(x.title, album)) return false;
      if (genre && !x.genres?.some((g) => contains(g.name, genre))) return false;
    } else if (type === "artists") {
      if (!contains(x.name, artist)) return false;
    }
    return true;
  });
}

async function settle(promise) {
  try {
    return { ok: true, value: await promise };
  } catch (error) {
    return { ok: false, error };
  }
}

/**
 * Search one category across providers.
 * @returns {{ items, hasMore, providers: Record<string,'ok'|'error'|'skipped'>, notes: string[] }}
 */
export async function searchCategory(q, type, { provider = "all", page = 1, limit = 20, artist, album, genre } = {}) {
  const notes = [];
  const status = {};
  const wantDeezer = (provider === "all" || provider === "deezer") && SUPPORT.deezer.includes(type);
  const wantItunes = (provider === "all" || provider === "itunes") && SUPPORT.itunes.includes(type);
  // Genre is only exposed per item by iTunes (tracks/albums).
  const genreOnlyItunes = !!genre && (type === "tracks" || type === "albums");

  // Fold artist/album filters into the query text so providers return relevant results.
  const fullQuery = [q, artist, album].filter(Boolean).join(" ").trim();
  const offset = (page - 1) * limit;

  const useDeezer = wantDeezer && !genreOnlyItunes;
  const [dzRes, itRes] = await Promise.all([
    useDeezer ? settle(deezer.search(fullQuery, SINGULAR[type], { limit, index: offset })) : null,
    // iTunes has no pagination; only query it on page 1 (it is the complement).
    wantItunes && (page === 1 || !useDeezer)
      ? settle(itunes.search(fullQuery, SINGULAR[type], { limit: genreOnlyItunes ? 100 : Math.min(limit, 25) }))
      : null,
  ]);

  status.deezer = !wantDeezer ? "skipped" : !useDeezer ? "skipped" : dzRes.ok ? "ok" : "error";
  status.itunes = !itRes ? "skipped" : itRes.ok ? "ok" : "error";
  if (genreOnlyItunes && wantDeezer) notes.push("Genre filter uses iTunes metadata; Deezer search results don't include genres.");
  if (type === "playlists" && provider === "itunes") notes.push("iTunes doesn't provide public playlists.");

  let items = [];
  let hasMore = false;
  if (dzRes?.ok) {
    items = items.concat(dzRes.value.items);
    hasMore = dzRes.value.hasMore;
  }
  if (itRes?.ok) {
    let extra = itRes.value.items;
    if (genreOnlyItunes || !useDeezer) extra = extra.slice(offset, offset + limit);
    items = items.concat(extra);
    if (!useDeezer) hasMore = itRes.value.items.length > offset + limit;
  }

  if (dzRes && !dzRes.ok && itRes?.ok) notes.push("Deezer is unavailable right now — showing iTunes results.");
  if (dzRes && !dzRes.ok && !itRes) {
    // Fallback: Deezer failed and iTunes wasn't queried yet.
    if (SUPPORT.itunes.includes(type)) {
      const fb = await settle(itunes.search(fullQuery, SINGULAR[type], { limit }));
      status.itunes = fb.ok ? "ok" : "error";
      if (fb.ok) {
        items = fb.value.items;
        notes.push("Deezer is unavailable right now — showing iTunes results.");
      }
    }
  }

  const allFailed = Object.values(status).every((s) => s !== "ok");
  if (allFailed && Object.values(status).some((s) => s === "error")) {
    const err = new Error("All music providers are currently unavailable.");
    err.status = 503;
    throw err;
  }

  items = applyFilters(dedupe(items, type), type, { artist, album, genre });
  return { items, hasMore, providers: status, notes };
}

/** "All" search: a compact top section for each category. */
export async function searchAll(q, opts = {}) {
  const limit = opts.limit || 8;
  const [tracks, artists, albums, playlists] = await Promise.all(
    SEARCH_TYPES.map((t) => settle(searchCategory(q, t, { ...opts, limit: t === "tracks" ? limit + 2 : limit, page: 1 })))
  );
  const out = {};
  const notes = new Set();
  const providers = {};
  for (const [t, r] of Object.entries({ tracks, artists, albums, playlists })) {
    out[t] = r.ok ? r.value.items.slice(0, t === "tracks" ? limit + 2 : limit) : [];
    if (r.ok) {
      r.value.notes.forEach((n) => notes.add(n));
      Object.assign(providers, Object.fromEntries(Object.entries(r.value.providers).filter(([, v]) => v !== "skipped")));
    }
  }
  if (![tracks, artists, albums, playlists].some((r) => r.ok)) {
    const err = new Error("All music providers are currently unavailable.");
    err.status = 503;
    throw err;
  }
  // Best match: an artist whose name matches the query closely, else the top track.
  const topArtist = out.artists.find((a) => key(a.name) === key(q));
  out.top = topArtist ? { kind: "artist", item: topArtist } : out.tracks[0] ? { kind: "track", item: out.tracks[0] } : null;
  return { ...out, providers, notes: [...notes] };
}

// ---------- entity lookups (dispatch by ID prefix) ----------
function badId() {
  const e = new Error("Invalid ID");
  e.status = 400;
  return e;
}

export async function getTrack(id) {
  const p = parseId(id);
  if (!p || p.provider === "musicbrainz") throw badId();
  return p.provider === "deezer" ? deezer.getTrack(p.raw) : itunes.getTrack(p.raw);
}

export async function getAlbum(id) {
  const p = parseId(id);
  if (!p || p.provider === "musicbrainz") throw badId();
  const album = p.provider === "deezer" ? await deezer.getAlbum(p.raw) : await itunes.getAlbum(p.raw);
  if (album && !album.duration && album.tracks?.length) {
    album.duration = album.tracks.reduce((s, t) => s + (t.duration || 0), 0);
  }
  return album;
}

export async function getAlbumDetails(id) {
  const album = await getAlbum(id);
  if (!album) return null;
  // More by this artist (best-effort).
  let moreByArtist = [];
  if (album.artist?.id) {
    const r = await settle(getArtistAlbums(album.artist.id));
    if (r.ok) moreByArtist = r.value.filter((a) => a.id !== album.id).slice(0, 12);
  }
  return { album, moreByArtist };
}

async function getArtistAlbums(artistId) {
  const p = parseId(artistId);
  return p.provider === "deezer" ? deezer.getArtistAlbums(p.raw) : itunes.getArtistAlbums(p.raw);
}

/**
 * Artist page data. iTunes artists are bridged to Deezer by name so they get
 * a picture and related artists; the iTunes catalog is still used for tracks.
 */
export async function getArtistDetails(id) {
  const p = parseId(id);
  if (!p || p.provider === "musicbrainz") throw badId();

  if (p.provider === "deezer") {
    const artist = await deezer.getArtist(p.raw);
    if (!artist) return null;
    const [top, albums, related] = await Promise.all([
      settle(deezer.getArtistTopTracks(p.raw, 10)),
      settle(deezer.getArtistAlbums(p.raw, 60)),
      settle(deezer.getRelatedArtists(p.raw, 12)),
    ]);
    return shapeArtist(artist, top, albums, related);
  }

  const artist = await itunes.getArtist(p.raw);
  if (!artist) return null;
  const [top, albums, bridged] = await Promise.all([
    settle(itunes.getArtistTopTracks(p.raw, 10)),
    settle(itunes.getArtistAlbums(p.raw, 60)),
    settle(deezer.findArtistByName(artist.name)),
  ]);
  let related = { ok: true, value: [] };
  if (bridged.ok && bridged.value && key(bridged.value.name) === key(artist.name)) {
    artist.picture = bridged.value.picture;
    artist.pictureSmall = bridged.value.pictureSmall;
    artist.fans = bridged.value.fans;
    artist.alternateId = bridged.value.id;
    related = await settle(deezer.getRelatedArtists(parseId(bridged.value.id).raw, 12));
  }
  return shapeArtist(artist, top, albums, related);
}

function shapeArtist(artist, top, albums, related) {
  const all = albums.ok ? albums.value : [];
  const seen = new Set();
  const uniq = all.filter((a) => {
    const k = key(a.title) + a.type;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const byDate = (a, b) => String(b.releaseDate || "").localeCompare(String(a.releaseDate || ""));
  return {
    artist,
    topTracks: top.ok ? top.value : [],
    albums: uniq.filter((a) => a.type === "album" || a.type === "compile").sort(byDate),
    singles: uniq.filter((a) => a.type === "single" || a.type === "ep").sort(byDate),
    related: related.ok ? related.value : [],
  };
}

export async function getArtistAbout(name) {
  return musicbrainz.getArtistProfile(name);
}

export async function getPlaylist(id) {
  const p = parseId(id);
  if (!p || p.provider !== "deezer") throw badId();
  return deezer.getPlaylist(p.raw);
}

/**
 * Trending content (Deezer charts). If Deezer is down, fall back to an
 * iTunes search for current hits so the home page still has playable music.
 */
export async function getTrending({ genreId = 0, limit = 20 } = {}) {
  const chart = await settle(deezer.getChart(genreId, limit));
  if (chart.ok && chart.value) return { ...chart.value, source: "deezer" };
  const year = new Date().getFullYear();
  const [tracks, albums] = await Promise.all([
    settle(itunes.search(`top hits ${year}`, "track", { limit })),
    settle(itunes.search(`${year}`, "album", { limit })),
  ]);
  if (!tracks.ok && !albums.ok) {
    const err = new Error("Trending music is temporarily unavailable.");
    err.status = 503;
    throw err;
  }
  return {
    tracks: tracks.ok ? tracks.value.items : [],
    albums: albums.ok ? albums.value.items : [],
    artists: [],
    playlists: [],
    source: "itunes",
  };
}

export async function getNewReleases(genreId = 0, limit = 20) {
  return deezer.getNewReleases(genreId, limit);
}

export async function getGenres() {
  return deezer.getGenres();
}

export async function getGenreDetails(id) {
  const [genre, chart, releases] = await Promise.all([
    deezer.getGenre(id),
    settle(deezer.getChart(id, 30)),
    settle(deezer.getNewReleases(id, 20)),
  ]);
  if (!genre) return null;
  return {
    genre,
    tracks: chart.ok && chart.value ? chart.value.tracks : [],
    albums: chart.ok && chart.value ? chart.value.albums : [],
    playlists: chart.ok && chart.value ? chart.value.playlists : [],
    newReleases: releases.ok ? releases.value : [],
  };
}
