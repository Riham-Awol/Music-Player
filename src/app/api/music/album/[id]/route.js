import { handler, json, HttpError } from "@/lib/api";
import { getAlbumDetails } from "@/services/music-search.service";
import { getAlbumInfo } from "@/services/musicbrainz.service";

/** GET /api/music/album/:id[?enrich=1] — album with track listing and total duration. */
export const GET = handler(async (request, { params }) => {
  const { id } = await params;
  const data = await getAlbumDetails(id);
  if (!data) throw new HttpError(404, "Album not found");
  let metadata = null;
  if (new URL(request.url).searchParams.get("enrich") === "1") {
    metadata = await getAlbumInfo(data.album.artist?.name, data.album.title).catch(() => null);
  }
  return json({ ...data, metadata }, { cache: 300 });
});
