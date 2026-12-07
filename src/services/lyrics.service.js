/**
 * Lyrics from LRCLIB (https://lrclib.net), a free, open lyrics database.
 * We request by artist/track (+ album and duration for accuracy), fall back to
 * LRCLIB search, and parse LRC timestamps for synchronized display.
 * LRCLIB asks clients to send an identifying User-Agent (see lib/http.js).
 */
import { cached } from "@/lib/cache";
import { fetchJson } from "@/lib/http";

const BASE = "https://lrclib.net/api";
const PROVIDER = "lrclib";

/** Parse LRC text ("[mm:ss.xx] line") into [{ time, text }] sorted by time. */
export function parseLrc(lrc) {
  if (!lrc) return [];
  const lines = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)];
    if (!stamps.length) continue;
    const text = raw.replace(/\[[^\]]*\]/g, "").trim();
    for (const s of stamps) {
      const frac = s[3] ? Number(s[3]) / 10 ** s[3].length : 0;
      lines.push({ time: Number(s[1]) * 60 + Number(s[2]) + frac, text });
    }
  }
  return lines.sort((a, b) => a.time - b.time);
}

const clean = (s) =>
  String(s || "")
    .replace(/\s*[([](feat\.?|ft\.?|with)\s[^)\]]*[)\]]/gi, "")
    .replace(/\s*-\s*(remaster(ed)?|radio edit|single version|live).*$/i, "")
    .trim();

function shape(rec) {
  if (!rec) return null;
  const synced = parseLrc(rec.syncedLyrics);
  return {
    found: true,
    instrumental: !!rec.instrumental,
    synced: synced.length ? synced : null,
    plain: rec.plainLyrics || (synced.length ? synced.map((l) => l.text).join("\n") : null),
    trackName: rec.trackName,
    artistName: rec.artistName,
    source: "LRCLIB",
    sourceUrl: "https://lrclib.net",
  };
}

export async function getLyrics({ artist, track, album, duration }) {
  const a = clean(artist);
  const t = clean(track);
  const key = `lyrics:${a}|${t}|${album || ""}|${duration || ""}`.toLowerCase();
  return cached(key, 86400, async () => {
    const params = new URLSearchParams({ artist_name: a, track_name: t });
    if (album) params.set("album_name", album);
    if (duration) params.set("duration", String(Math.round(duration)));
    let rec = await fetchJson(`${BASE}/get?${params}`, { provider: PROVIDER, timeoutMs: 8000 });

    if (!rec || (!rec.syncedLyrics && !rec.plainLyrics && !rec.instrumental)) {
      const results = await fetchJson(
        `${BASE}/search?${new URLSearchParams({ track_name: t, artist_name: a })}`,
        { provider: PROVIDER, timeoutMs: 8000 }
      );
      const candidates = Array.isArray(results) ? results : [];
      const near = (r) => !duration || !r.duration || Math.abs(r.duration - duration) <= 8;
      rec =
        candidates.find((r) => r.syncedLyrics && near(r)) ||
        candidates.find((r) => (r.plainLyrics || r.instrumental) && near(r)) ||
        null;
    }
    return shape(rec) || { found: false, source: "LRCLIB", sourceUrl: "https://lrclib.net" };
  });
}
