import { z } from "zod";
import { handler, json, readJson, requireUser } from "@/lib/api";
import { addTracksToPlaylist, removeTrackFromPlaylist, reorderPlaylist } from "@/services/library.service";
import { trackInput, externalId } from "@/lib/validation";

const idSchema = z.string().min(1).max(40);

/** POST /api/playlists/:id/tracks { tracks: Track[] } — add (duplicates skipped) */
export const POST = handler(async (request, { params }) => {
  const userId = await requireUser();
  const id = idSchema.parse((await params).id);
  const { tracks } = z.object({ tracks: z.array(trackInput).min(1).max(500) }).parse(await readJson(request));
  return json(await addTracksToPlaylist(userId, id, tracks));
});

/** PUT /api/playlists/:id/tracks { order: trackId[] } — reorder */
export const PUT = handler(async (request, { params }) => {
  const userId = await requireUser();
  const id = idSchema.parse((await params).id);
  const { order } = z.object({ order: z.array(externalId).max(1000) }).parse(await readJson(request));
  await reorderPlaylist(userId, id, order);
  return json({ ok: true });
});

/** DELETE /api/playlists/:id/tracks?trackId=dz-123 — remove */
export const DELETE = handler(async (request, { params }) => {
  const userId = await requireUser();
  const id = idSchema.parse((await params).id);
  const trackId = externalId.parse(new URL(request.url).searchParams.get("trackId"));
  await removeTrackFromPlaylist(userId, id, trackId);
  return json({ ok: true });
});
