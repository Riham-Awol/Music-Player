/**
 * MusicBrainz (https://musicbrainz.org/doc/MusicBrainz_API).
 * Open metadata used to enrich artists, albums and recordings: type, origin,
 * active years, genres, release dates and official links.
 * Terms: max 1 request/second and an identifying User-Agent (see lib/http.js).
 * Data is CC0 / CC BY-NC-SA; we attribute MusicBrainz in the UI.
 */
import { cached } from "@/lib/cache";
import { fetchJson } from "@/lib/http";

const BASE = "https://musicbrainz.org/ws/2";
const PROVIDER = "musicbrainz";
const DAY = 86400;

const mb = (path, ttl = DAY) =>
  cached(`mb:${path}`, ttl, () => fetchJson(`${BASE}${path}${path.includes("?") ? "&" : "?"}fmt=json`, { provider: PROVIDER, retries: 1 }), {
    staleSeconds: 7 * DAY,
  });

const esc = (s) => String(s).replace(/(["\\])/g, "\\$1");
const norm = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const LINK_TYPES = {
  "official homepage": "Official website",
  wikipedia: "Wikipedia",
  wikidata: "Wikidata",
  "social network": "Social",
  youtube: "YouTube",
  bandcamp: "Bandcamp",
  soundcloud: "SoundCloud",
  "last.fm": "Last.fm",
  discogs: "Discogs",
  allmusic: "AllMusic",
};

function pickLinks(relations = []) {
  const seen = new Set();
  const out = [];
  for (const r of relations) {
    const label = LINK_TYPES[r.type];
    const url = r.url?.resource;
    if (!label || !url || seen.has(label + url) || !/^https?:\/\//.test(url)) continue;
    if (label === "Social" && out.filter((l) => l.label === "Social").length >= 2) continue;
    seen.add(label + url);
    out.push({ label, url });
  }
  return out.slice(0, 8);
}

function topGenres(entity) {
  const list = (entity.genres?.length ? entity.genres : entity.tags) || [];
  return [...list].sort((a, b) => (b.count || 0) - (a.count || 0)).slice(0, 6).map((g) => g.name);
}

/** Look up an artist by name and return a normalized metadata profile, or null. */
export async function getArtistProfile(name) {
  if (!name) return null;
  const found = await mb(`/artist?query=${encodeURIComponent(`artist:"${esc(name)}"`)}&limit=5`);
  const candidates = found?.artists || [];
  const match = candidates.find((a) => norm(a.name) === norm(name) && (a.score ?? 0) >= 90) || candidates.find((a) => (a.score ?? 0) >= 95);
  if (!match) return null;
  const a = await mb(`/artist/${match.id}?inc=genres+tags+url-rels`);
  if (!a) return null;
  const life = a["life-span"] || {};
  return {
    mbid: a.id,
    name: a.name,
    type: a.type || null,
    disambiguation: a.disambiguation || null,
    country: a.country || null,
    area: a.area?.name || null,
    beginArea: a["begin-area"]?.name || null,
    begin: life.begin || null,
    end: life.ended ? life.end || null : null,
    genres: topGenres(a),
    links: pickLinks(a.relations),
    source: "MusicBrainz",
    sourceUrl: `https://musicbrainz.org/artist/${a.id}`,
  };
}

/** Release-group metadata for an album (first release date, primary type, genres). */
export async function getAlbumInfo(artistName, title) {
  if (!artistName || !title) return null;
  const q = `releasegroup:"${esc(title)}" AND artist:"${esc(artistName)}"`;
  const found = await mb(`/release-group?query=${encodeURIComponent(q)}&limit=3`);
  const rg = (found?.["release-groups"] || []).find((r) => (r.score ?? 0) >= 90);
  if (!rg) return null;
  return {
    mbid: rg.id,
    title: rg.title,
    primaryType: rg["primary-type"] || null,
    secondaryTypes: rg["secondary-types"] || [],
    firstReleaseDate: rg["first-release-date"] || null,
    genres: topGenres(rg),
    source: "MusicBrainz",
    sourceUrl: `https://musicbrainz.org/release-group/${rg.id}`,
  };
}

/** Recording metadata, by ISRC when available (most reliable) or by title + artist. */
export async function getRecordingInfo({ isrc, title, artistName }) {
  let rec = null;
  if (isrc) {
    const data = await mb(`/isrc/${encodeURIComponent(isrc)}?inc=artist-credits+releases`);
    rec = data?.recordings?.[0] || null;
  }
  if (!rec && title && artistName) {
    const q = `recording:"${esc(title)}" AND artist:"${esc(artistName)}"`;
    const data = await mb(`/recording?query=${encodeURIComponent(q)}&limit=3`);
    rec = (data?.recordings || []).find((r) => (r.score ?? 0) >= 90) || null;
  }
  if (!rec) return null;
  return {
    mbid: rec.id,
    title: rec.title,
    length: rec.length ? Math.round(rec.length / 1000) : null,
    firstReleaseDate: rec["first-release-date"] || null,
    artists: (rec["artist-credit"] || []).map((c) => c.name),
    releases: (rec.releases || []).slice(0, 5).map((r) => ({ title: r.title, date: r.date || null, country: r.country || null })),
    source: "MusicBrainz",
    sourceUrl: `https://musicbrainz.org/recording/${rec.id}`,
  };
}
