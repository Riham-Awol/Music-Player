import { z } from "zod";
import { handler, json, requireUser, HttpError } from "@/lib/api";
import { removeFavorite } from "@/services/library.service";
import { externalId } from "@/lib/validation";

/** DELETE /api/favorites/:id?type=track|album|artist — :id is the catalog id (e.g. dz-123) */
export const DELETE = handler(async (request, { params }) => {
  const userId = await requireUser();
  const id = externalId.parse(decodeURIComponent((await params).id));
  const type = z.enum(["track", "album", "artist"]).parse(new URL(request.url).searchParams.get("type") || "track");
  const removed = await removeFavorite(userId, type, id);
  if (!removed) throw new HttpError(404, "Not in your favorites");
  return json({ ok: true });
});
