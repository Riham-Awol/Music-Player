import { z } from "zod";
import { handler, json, getUserId } from "@/lib/api";
import { pageParams } from "@/lib/api";
import { searchAll, searchCategory } from "@/services/music-search.service";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  q: z.string().trim().min(1, "Enter something to search for").max(120),
  type: z.enum(["all", "tracks", "artists", "albums", "playlists"]).default("all"),
  provider: z.enum(["all", "deezer", "itunes"]).default("all"),
  artist: z.string().trim().max(80).optional(),
  album: z.string().trim().max(80).optional(),
  genre: z.string().trim().max(40).optional(),
  record: z.enum(["0", "1"]).optional(),
});

/**
 * GET /api/music/search?q=&type=all|tracks|artists|albums|playlists
 *   &provider=all|deezer|itunes&artist=&album=&genre=&page=&limit=&record=1
 * `record=1` stores the query in the signed-in user's search history.
 */
export const GET = handler(async (request) => {
  const sp = new URL(request.url).searchParams;
  const params = schema.parse(Object.fromEntries([...sp.entries()].filter(([, v]) => v !== "")));
  const { page, limit } = pageParams(sp, { defaultLimit: 20, maxLimit: 50 });
  const filters = { provider: params.provider, artist: params.artist, album: params.album, genre: params.genre };

  if (params.record === "1") {
    const userId = await getUserId();
    if (userId) {
      const query = params.q.slice(0, 200);
      await prisma.searchHistory
        .upsert({ where: { userId_query: { userId, query } }, create: { userId, query }, update: { createdAt: new Date() } })
        .catch(() => {});
    }
  }

  if (params.type === "all") {
    const results = await searchAll(params.q, { ...filters, limit: Math.min(limit, 10) });
    return json({ query: params.q, type: "all", ...results }, { cache: 300 });
  }
  const result = await searchCategory(params.q, params.type, { ...filters, page, limit });
  return json({ query: params.q, type: params.type, page, limit, ...result }, { cache: 300 });
});
