import { handler, json, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { listPlaylists } from "@/services/library.service";

/** GET /api/me/library — compact library index used to render heart states and menus. */
export const GET = handler(async () => {
  const userId = await requireUser();
  const [tracks, albums, artists, playlists] = await Promise.all([
    prisma.favoriteTrack.findMany({ where: { userId }, select: { trackId: true } }),
    prisma.favoriteAlbum.findMany({ where: { userId }, select: { albumId: true } }),
    prisma.favoriteArtist.findMany({ where: { userId }, select: { artistId: true } }),
    listPlaylists(userId, { take: 200 }),
  ]);
  return json({
    favoriteTrackIds: tracks.map((t) => t.trackId),
    favoriteAlbumIds: albums.map((a) => a.albumId),
    favoriteArtistIds: artists.map((a) => a.artistId),
    playlists: playlists.items,
  });
});
