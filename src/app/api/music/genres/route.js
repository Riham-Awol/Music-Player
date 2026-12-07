import { handler, json } from "@/lib/api";
import { getGenres } from "@/services/music-search.service";

/** GET /api/music/genres */
export const GET = handler(async () => json({ genres: await getGenres() }, { cache: 86400 }));
