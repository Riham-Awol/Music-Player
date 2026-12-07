import { handler, json, HttpError } from "@/lib/api";
import { getPlaylist } from "@/services/music-search.service";

/** GET /api/music/playlist/:id — a public (Deezer) playlist with its tracks. */
export const GET = handler(async (_request, { params }) => {
  const { id } = await params;
  const playlist = await getPlaylist(id);
  if (!playlist) throw new HttpError(404, "Playlist not found");
  return json({ playlist }, { cache: 300 });
});
