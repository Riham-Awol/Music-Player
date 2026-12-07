/**
 * iTunes Search API (https://performance-partners.apple.com/search-api).
 * Secondary catalog: song/album/artist search, artwork and 30-second previews.
 * Apple limits this API to roughly 20 calls per minute, so it is used as a
 * complement and fallback to Deezer and cached aggressively.
 */
import { cached } from "@/lib/cache";
import { fetchJson } from "@/lib/http";
import { makeId } from "@/lib/ids";

const BASE = "https://itunes.apple.com";
const PROVIDER = "itunes";
const COUNTRY = process.env.ITUNES_COUNTRY || "US";

async function it(path, ttl = 1800) {
  return cached(`it:${path}`, ttl, () => fetchJson(`${BASE}${path}`, { provider: PROVIDER, timeoutMs: 9000 }));
}

function art(url, size = 600) {
  if (!url) return null;
  return url.replace(/\/\d+x\d+bb\.(jpg|png)$/, `/${size}x${size}bb.$1`);
}

export function normalizeTrack(r) {
  if (!r || r.wrapperType !== "track" || r.kind !== "song") return null;
  return {
    id: makeId(PROVIDER, r.trackId),
    provider: PROVIDER,
    title: r.trackName,
    artist: { id: makeId(PROVIDER, r.artistId), name: r.artistName },
    album: r.collectionId
      ? {
          id: makeId(PROVIDER, r.collectionId),
          title: r.collectionName,
          cover: art(r.artworkUrl100, 600),
          coverSmall: art(r.artworkUrl100, 200),
        }
      : null,
    duration: r.trackTimeMillis ? Math.round(r.trackTimeMillis / 1000) : 0,
    previewUrl: r.previewUrl || null,
    explicit: r.trackExplicitness === "explicit",
    isrc: null,
    genre: r.primaryGenreName || null,
    trackNumber: r.trackNumber ?? null,
    diskNumber: r.discNumber ?? null,
    releaseDate: r.releaseDate ? r.releaseDate.slice(0, 10) : null,
    link: r.trackViewUrl || null,
  };
}

export function normalizeAlbum(r) {
  if (!r || r.wrapperType !== "collection") return null;
  const count = r.trackCount ?? null;
  return {
    id: makeId(PROVIDER, r.collectionId),
    provider: PROVIDER,
    title: r.collectionName,
    artist: { id: makeId(PROVIDER, r.artistId), name: r.artistName },
    cover: art(r.artworkUrl100, 600),
    coverSmall: art(r.artworkUrl100, 200),
    releaseDate: r.releaseDate ? r.releaseDate.slice(0, 10) : null,
    trackCount: count,
    type: count !== null && count <= 3 ? "single" : "album",
    explicit: r.collectionExplicitness === "explicit",
    genres: r.primaryGenreName ? [{ id: null, name: r.primaryGenreName }] : [],
    duration: null,
    label: r.copyright || null,
    link: r.collectionViewUrl || null,
  };
}

export function normalizeArtist(r) {
  if (!r || r.wrapperType !== "artist") return null;
  return {
    id: makeId(PROVIDER, r.artistId),
    provider: PROVIDER,
    name: r.artistName,
    // The iTunes API does not expose artist images.
    picture: null,
    pictureSmall: null,
    fans: null,
    albumCount: null,
    genre: r.primaryGenreName || null,
    link: r.artistLinkUrl || null,
  };
}

const ENTITY = { track: "song", album: "album", artist: "musicArtist" };
const NORMALIZE = { track: normalizeTrack, album: normalizeAlbum, artist: normalizeArtist };

export async function search(q, type = "track", { limit = 20 } = {}) {
  const entity = ENTITY[type];
  if (!entity) return { items: [], total: 0, hasMore: false };
  const data = await it(
    `/search?term=${encodeURIComponent(q)}&media=music&entity=${entity}&limit=${Math.min(limit, 200)}&country=${COUNTRY}`,
    1800
  );
  const items = (data?.results || []).map(NORMALIZE[type]).filter(Boolean);
  return { items, total: data?.resultCount ?? items.length, hasMore: false };
}

export async function getTrack(id) {
  const data = await it(`/lookup?id=${id}&country=${COUNTRY}`, 3600);
  return normalizeTrack(data?.results?.[0]);
}

export async function getAlbum(id) {
  const data = await it(`/lookup?id=${id}&entity=song&country=${COUNTRY}`, 3600);
  const results = data?.results || [];
  const album = normalizeAlbum(results.find((r) => r.wrapperType === "collection"));
  if (!album) return null;
  album.tracks = results
    .map(normalizeTrack)
    .filter(Boolean)
    .sort((a, b) => (a.diskNumber || 1) - (b.diskNumber || 1) || (a.trackNumber || 0) - (b.trackNumber || 0));
  album.duration = album.tracks.reduce((s, t) => s + (t.duration || 0), 0) || null;
  return album;
}

export async function getArtist(id) {
  const data = await it(`/lookup?id=${id}&country=${COUNTRY}`, 3600);
  return normalizeArtist(data?.results?.[0]);
}

export async function getArtistAlbums(id, limit = 50) {
  const data = await it(`/lookup?id=${id}&entity=album&limit=${limit}&country=${COUNTRY}`, 3600);
  return (data?.results || []).map(normalizeAlbum).filter(Boolean);
}

export async function getArtistTopTracks(id, limit = 10) {
  const data = await it(`/lookup?id=${id}&entity=song&limit=${limit}&country=${COUNTRY}`, 3600);
  return (data?.results || []).map(normalizeTrack).filter(Boolean);
}
