import { z } from "zod";
import { handler, json, readJson, requireUser, pageParams } from "@/lib/api";
import { listPlaylists, createPlaylist } from "@/services/library.service";
import { trackInput, imageDataUrl } from "@/lib/validation";

const createSchema = z.object({
  name: z.string().trim().min(1, "is required").max(100),
  description: z.string().trim().max(300).optional(),
  coverImage: imageDataUrl.nullable().optional(),
  tracks: z.array(trackInput).max(1000).optional(),
});

/** GET /api/playlists?page=&limit= */
export const GET = handler(async (request) => {
  const userId = await requireUser();
  const { page, limit, skip } = pageParams(new URL(request.url).searchParams, { defaultLimit: 50, maxLimit: 100 });
  const { items, total } = await listPlaylists(userId, { skip, take: limit });
  return json({ items, total, page, limit, hasMore: skip + items.length < total });
});

/** POST /api/playlists { name, description?, coverImage?, tracks? } */
export const POST = handler(async (request) => {
  const userId = await requireUser();
  const data = createSchema.parse(await readJson(request));
  const playlist = await createPlaylist(userId, data);
  return json({ playlist }, { status: 201 });
});
