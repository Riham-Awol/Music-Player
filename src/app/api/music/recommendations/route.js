import { handler, json, getUserId } from "@/lib/api";
import { recommend } from "@/services/recommendation.service";
import { getUserSignals } from "@/services/library.service";
import { isValidId } from "@/lib/ids";

/**
 * GET /api/music/recommendations
 * Signed-in users: signals come from favorites, listening history and genre
 * preferences in the database. Guests may pass local listening history as
 * ?artists=dz-1~Name,dz-2~Name (most recent first).
 */
export const GET = handler(async (request) => {
  const userId = await getUserId();
  let signals;
  if (userId) {
    signals = await getUserSignals(userId);
  } else {
    const raw = new URL(request.url).searchParams.get("artists") || "";
    const recentTracks = raw
      .split(",")
      .slice(0, 20)
      .map((pair) => {
        const [id, ...rest] = pair.split("~");
        const name = rest.join("~").trim().slice(0, 200);
        return name ? { trackId: null, artistId: isValidId(id) ? id : null, artistName: name } : null;
      })
      .filter(Boolean);
    signals = { recentTracks };
  }
  const result = await recommend(signals);
  return json({ personalized: !!userId || signals.recentTracks?.length > 0, ...result });
});
