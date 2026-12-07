import { handler, json, HttpError } from "@/lib/api";
import { getArtistDetails } from "@/services/music-search.service";

/** GET /api/music/artist/:id — artist, top tracks, albums, singles, related artists. */
export const GET = handler(async (_request, { params }) => {
  const { id } = await params;
  const data = await getArtistDetails(id);
  if (!data) throw new HttpError(404, "Artist not found");
  return json(data, { cache: 600 });
});
