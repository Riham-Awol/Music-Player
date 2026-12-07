/**
 * Recommendations.
 *
 * The engine is transparent and rule-based: every recommended item carries a
 * human-readable `reason`. Engines share one interface —
 *   (signals, options) => Promise<{ sections: Section[], seeds }>
 * — so a future AI/embedding engine can be registered in ENGINES without
 * touching callers.
 *
 * Signals (all optional):
 *   favoriteArtists: [{ artistId, name }]
 *   favoriteTracks:  [{ trackId, artistId, artistName }]
 *   recentTracks:    [{ trackId, artistId, artistName, playedAt }]
 *   favoriteGenres:  [{ id, name }]
 *   allowExplicit:   boolean
 */
import * as deezer from "@/services/deezer.service";
import { parseId } from "@/lib/ids";

const WEIGHTS = { favoriteArtist: 5, favoriteTrack: 3, recentPlay: 1 };
const MAX_SEEDS = 3;
const RELATED_PER_SEED = 4;

async function settle(p) {
  try {
    return await p;
  } catch {
    return null;
  }
}

/** Score artists by affinity. Recent plays decay with a 14-day half-life. */
export function scoreArtists(signals, now = Date.now()) {
  const scores = new Map();
  const bump = (id, name, w) => {
    if (!name) return;
    const k = id || `name:${name.toLowerCase()}`;
    const cur = scores.get(k) || { id: id || null, name, score: 0 };
    cur.score += w;
    scores.set(k, cur);
  };
  for (const a of signals.favoriteArtists || []) bump(a.artistId, a.name, WEIGHTS.favoriteArtist);
  for (const t of signals.favoriteTracks || []) bump(t.artistId, t.artistName, WEIGHTS.favoriteTrack);
  for (const t of signals.recentTracks || []) {
    const ageDays = t.playedAt ? (now - new Date(t.playedAt).getTime()) / 86400000 : 0;
    bump(t.artistId, t.artistName, WEIGHTS.recentPlay * Math.pow(0.5, Math.max(0, ageDays) / 14));
  }
  return [...scores.values()].sort((a, b) => b.score - a.score);
}

/** Resolve an artist seed to a Deezer artist id (bridging iTunes by name). */
async function toDeezerArtist(seed) {
  const p = parseId(seed.id || "");
  if (p?.provider === "deezer") return { id: p.raw, name: seed.name };
  const found = await settle(deezer.findArtistByName(seed.name));
  if (found && found.name.toLowerCase() === seed.name.toLowerCase()) return { id: parseId(found.id).raw, name: found.name };
  return null;
}

function makeFilter(signals) {
  const known = new Set([
    ...(signals.favoriteTracks || []).map((t) => t.trackId),
    ...(signals.recentTracks || []).map((t) => t.trackId),
  ]);
  const used = new Set();
  return (tracks, { maxPerArtist = 2, excludeKnown = true } = {}) => {
    const perArtist = new Map();
    return tracks.filter((t) => {
      if (!t?.previewUrl) return false; // only recommend playable music
      if (signals.allowExplicit === false && t.explicit) return false;
      if (used.has(t.id) || (excludeKnown && known.has(t.id))) return false;
      const a = t.artist?.id || t.artist?.name;
      const n = perArtist.get(a) || 0;
      if (n >= maxPerArtist) return false;
      perArtist.set(a, n + 1);
      used.add(t.id);
      return true;
    });
  };
}

async function ruleBasedEngine(signals, { limit = 20 } = {}) {
  const sections = [];
  const pick = makeFilter(signals);
  const ranked = scoreArtists(signals);

  const seeds = (await Promise.all(ranked.slice(0, MAX_SEEDS + 2).map(toDeezerArtist))).filter(Boolean).slice(0, MAX_SEEDS);
  const seedIds = new Set(seeds.map((s) => s.id));

  // 1) "Because you like X": top tracks from related artists.
  const relatedSections = await Promise.all(
    seeds.map(async (seed) => {
      const related = ((await settle(deezer.getRelatedArtists(seed.id, 10))) || []).filter(
        (a) => !seedIds.has(parseId(a.id).raw)
      );
      const chosen = related.slice(0, RELATED_PER_SEED);
      const tracks = (await Promise.all(chosen.map((a) => settle(deezer.getArtistTopTracks(parseId(a.id).raw, 5))))).flat().filter(Boolean);
      // Interleave artists so the section isn't dominated by one.
      tracks.sort((a, b) => (b.rank || 0) - (a.rank || 0));
      return { seed, related: chosen, tracks };
    })
  );
  for (const { seed, related, tracks } of relatedSections) {
    const items = pick(tracks).slice(0, 10).map((t) => ({ ...t, reason: `Because you like ${seed.name}` }));
    if (items.length) {
      sections.push({ id: `related-${seed.id}`, kind: "tracks", title: `Because you like ${seed.name}`, reason: `Artists similar to ${seed.name}`, items });
    }
    if (related.length) {
      sections.push({
        id: `artists-${seed.id}`,
        kind: "artists",
        title: `Fans of ${seed.name} also like`,
        reason: `Related to ${seed.name} on Deezer`,
        items: related.map((a) => ({ ...a, reason: `Related to ${seed.name}` })),
      });
    }
  }

  // 2) "More from your top artists": seed top tracks you haven't played.
  const deeper = (await Promise.all(seeds.map((s) => settle(deezer.getArtistTopTracks(s.id, 10))))).flat().filter(Boolean);
  const deeperItems = pick(deeper, { maxPerArtist: 3 })
    .slice(0, 12)
    .map((t) => ({ ...t, reason: `You listen to ${t.artist?.name}` }));
  if (deeperItems.length) {
    sections.push({ id: "deeper", kind: "tracks", title: "Deeper cuts from your top artists", reason: "Popular songs you haven't played yet", items: deeperItems });
  }

  // 3) Favorite genres.
  for (const g of (signals.favoriteGenres || []).slice(0, 3)) {
    const chart = await settle(deezer.getChart(g.id, 25));
    const items = pick(chart?.tracks || []).slice(0, 10).map((t) => ({ ...t, reason: `Popular in ${g.name}` }));
    if (items.length) sections.push({ id: `genre-${g.id}`, kind: "tracks", title: `Popular in ${g.name}`, reason: "From your favorite genres", items });
  }

  // 4) Cold start / top-up: global chart.
  const total = sections.filter((s) => s.kind === "tracks").reduce((n, s) => n + s.items.length, 0);
  if (total < limit) {
    const chart = await settle(deezer.getChart(0, 40));
    const items = pick(chart?.tracks || [], { maxPerArtist: 1 })
      .slice(0, Math.max(10, limit - total))
      .map((t) => ({ ...t, reason: seeds.length ? "Trending now" : "Trending now — play, like or follow to personalize" }));
    if (items.length) sections.push({ id: "trending", kind: "tracks", title: seeds.length ? "Trending picks" : "Start here", reason: "Popular on Deezer right now", items });
  }

  return {
    engine: "rule-based",
    seeds: seeds.map((s) => ({ id: `dz-${s.id}`, name: s.name })),
    sections,
  };
}

const ENGINES = { "rule-based": ruleBasedEngine };

export async function recommend(signals, { engine = "rule-based", limit = 20 } = {}) {
  const run = ENGINES[engine] || ENGINES["rule-based"];
  return run(signals || {}, { limit });
}
