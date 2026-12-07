import { z } from "zod";
import { handler, json } from "@/lib/api";
import { getArtistAbout } from "@/services/music-search.service";

/** GET /api/music/artist/:id/about?name= — MusicBrainz metadata for an artist. */
export const GET = handler(async (request) => {
  const name = z.string().trim().min(1).max(200).parse(new URL(request.url).searchParams.get("name"));
  try {
    const about = await getArtistAbout(name);
    return json({ about }, { cache: 86400 });
  } catch {
    // Enrichment is optional: report unavailability without failing the page.
    return json({ about: null, unavailable: true }, { cache: 60 });
  }
});
