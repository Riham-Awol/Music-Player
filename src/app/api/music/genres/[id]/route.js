import { z } from "zod";
import { handler, json, HttpError } from "@/lib/api";
import { getGenreDetails } from "@/services/music-search.service";

/** GET /api/music/genres/:id — genre chart, artists and new releases. */
export const GET = handler(async (_request, { params }) => {
  const { id } = await params;
  const genreId = z.coerce.number().int().min(1).max(100000).parse(id);
  const data = await getGenreDetails(genreId);
  if (!data) throw new HttpError(404, "Genre not found");
  return json(data, { cache: 900 });
});
