import { z } from "zod";
import { handler, json } from "@/lib/api";
import { getLyrics } from "@/services/lyrics.service";

const schema = z.object({
  artist: z.string().trim().min(1).max(200),
  track: z.string().trim().min(1).max(200),
  album: z.string().trim().max(200).optional(),
  duration: z.coerce.number().int().min(1).max(36000).optional(),
});

/** GET /api/music/lyrics?artist=&track=&album=&duration= */
export const GET = handler(async (request) => {
  const sp = new URL(request.url).searchParams;
  const q = schema.parse(Object.fromEntries([...sp.entries()].filter(([, v]) => v !== "")));
  try {
    const lyrics = await getLyrics(q);
    return json(lyrics, { cache: lyrics.found ? 86400 : 3600 });
  } catch {
    return json({ found: false, unavailable: true, source: "LRCLIB", sourceUrl: "https://lrclib.net" }, { status: 503 });
  }
});
