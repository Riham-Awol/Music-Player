import { z } from "zod";
import { handler, json } from "@/lib/api";
import { getTrending, getNewReleases } from "@/services/music-search.service";

/** GET /api/music/trending?genre=0&limit=20 — charts + new releases. */
export const GET = handler(async (request) => {
  const sp = new URL(request.url).searchParams;
  const genreId = z.coerce.number().int().min(0).max(100000).parse(sp.get("genre") || "0");
  const limit = z.coerce.number().int().min(1).max(50).parse(sp.get("limit") || "20");
  const [trending, newReleases] = await Promise.all([getTrending({ genreId, limit }), getNewReleases(genreId, 20).catch(() => [])]);
  return json({ ...trending, newReleases }, { cache: 600 });
});
