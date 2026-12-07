import { handler, json, HttpError } from "@/lib/api";
import { getTrack } from "@/services/music-search.service";
import { getRecordingInfo } from "@/services/musicbrainz.service";

/** GET /api/music/track/:id[?enrich=1] — fresh track data (incl. a current preview URL). */
export const GET = handler(async (request, { params }) => {
  const { id } = await params;
  const track = await getTrack(id);
  if (!track) throw new HttpError(404, "Track not found");
  let metadata = null;
  if (new URL(request.url).searchParams.get("enrich") === "1") {
    metadata = await getRecordingInfo({ isrc: track.isrc, title: track.title, artistName: track.artist?.name }).catch(() => null);
  }
  // Short CDN cache: Deezer preview URLs are signed and expire.
  return json({ track, metadata }, { cache: 120 });
});
