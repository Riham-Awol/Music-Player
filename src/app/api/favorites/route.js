import { z } from "zod";
import { handler, json, readJson, requireUser, pageParams } from "@/lib/api";
import { listFavorites, addFavorite } from "@/services/library.service";
import { trackInput, albumInput, artistInput } from "@/lib/validation";

const postSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("track"), item: trackInput }),
  z.object({ type: z.literal("album"), item: albumInput }),
  z.object({ type: z.literal("artist"), item: artistInput }),
]);

/** GET /api/favorites?type=tracks|albums|artists&page=&limit= */
export const GET = handler(async (request) => {
  const userId = await requireUser();
  const sp = new URL(request.url).searchParams;
  const type = z.enum(["tracks", "albums", "artists"]).parse(sp.get("type") || "tracks");
  const { page, limit, skip } = pageParams(sp, { defaultLimit: 50, maxLimit: 100 });
  const { items, total } = await listFavorites(userId, type, { skip, take: limit });
  return json({ type, items, total, page, limit, hasMore: skip + items.length < total });
});

/** POST /api/favorites { type: "track"|"album"|"artist", item } */
export const POST = handler(async (request) => {
  const userId = await requireUser();
  const { type, item } = postSchema.parse(await readJson(request));
  await addFavorite(userId, type, item);
  return json({ ok: true, type, id: item.id }, { status: 201 });
});
