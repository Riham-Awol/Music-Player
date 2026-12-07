import { z } from "zod";
import { handler, json, readJson, requireUser } from "@/lib/api";
import { getPlaylist, updatePlaylist, deletePlaylist } from "@/services/library.service";
import { imageDataUrl } from "@/lib/validation";

const idSchema = z.string().min(1).max(40);
const updateSchema = z
  .object({
    name: z.string().trim().min(1, "is required").max(100).optional(),
    description: z.string().trim().max(300).nullable().optional(),
    coverImage: imageDataUrl.nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, "Nothing to update");

/** GET /api/playlists/:id */
export const GET = handler(async (_request, { params }) => {
  const userId = await requireUser();
  const id = idSchema.parse((await params).id);
  return json({ playlist: await getPlaylist(userId, id) });
});

/** PUT /api/playlists/:id { name?, description?, coverImage? } */
export const PUT = handler(async (request, { params }) => {
  const userId = await requireUser();
  const id = idSchema.parse((await params).id);
  const data = updateSchema.parse(await readJson(request));
  return json({ playlist: await updatePlaylist(userId, id, data) });
});

/** DELETE /api/playlists/:id */
export const DELETE = handler(async (_request, { params }) => {
  const userId = await requireUser();
  const id = idSchema.parse((await params).id);
  await deletePlaylist(userId, id);
  return json({ ok: true });
});
