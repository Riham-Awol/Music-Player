/**
 * Personal library persistence (playlists, favorites, history, preferences).
 * Rows store external IDs plus a small display snapshot; see prisma/schema.prisma.
 */
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/api";
import { parseId } from "@/lib/ids";

const HISTORY_LIMIT = 500;
const PLAYLIST_TRACK_LIMIT = 1000;

const safeCover = (u) => (typeof u === "string" && u.startsWith("https://") && u.length <= 512 ? u : null);

/** Normalized track (validated by trackInput) → snapshot columns. */
export function trackToRow(t) {
  return {
    trackId: t.id,
    title: t.title.slice(0, 255),
    artistId: t.artist?.id || null,
    artistName: (t.artist?.name || "Unknown artist").slice(0, 255),
    albumId: t.album?.id || null,
    albumTitle: t.album?.title?.slice(0, 255) || null,
    cover: safeCover(t.album?.coverSmall) || safeCover(t.album?.cover),
    duration: t.duration || 0,
    hasPreview: t.hasPreview ?? !!t.previewUrl,
  };
}

/** Snapshot row → normalized track. previewUrl is resolved fresh at play time. */
export function rowToTrack(r) {
  const p = parseId(r.trackId);
  return {
    id: r.trackId,
    provider: p?.provider || null,
    title: r.title,
    artist: { id: r.artistId, name: r.artistName },
    album: r.albumId || r.albumTitle ? { id: r.albumId, title: r.albumTitle, cover: r.cover, coverSmall: r.cover } : null,
    duration: r.duration,
    previewUrl: null,
    hasPreview: r.hasPreview,
  };
}

// ---------------- playlists ----------------
const playlistSummary = (p) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  coverImage: p.coverImage,
  trackCount: p._count?.tracks ?? p.tracks?.length ?? 0,
  // Fallback mosaic from the first tracks' artwork.
  previewCovers: (p.tracks || []).map((t) => t.cover).filter(Boolean).slice(0, 4),
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

export async function listPlaylists(userId, { skip = 0, take = 50 } = {}) {
  const [items, total] = await Promise.all([
    prisma.playlist.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      skip,
      take,
      include: { _count: { select: { tracks: true } }, tracks: { orderBy: { position: "asc" }, take: 4, select: { cover: true } } },
    }),
    prisma.playlist.count({ where: { userId } }),
  ]);
  return { items: items.map(playlistSummary), total };
}

async function ownedPlaylist(userId, id) {
  const p = await prisma.playlist.findFirst({ where: { id, userId }, select: { id: true } });
  if (!p) throw new HttpError(404, "Playlist not found");
  return p;
}

export async function createPlaylist(userId, { name, description, coverImage, tracks = [] }) {
  const count = await prisma.playlist.count({ where: { userId } });
  if (count >= 500) throw new HttpError(400, "You've reached the playlist limit.");
  const seen = new Set();
  const rows = tracks
    .filter((t) => !seen.has(t.id) && seen.add(t.id))
    .slice(0, PLAYLIST_TRACK_LIMIT)
    .map((t, i) => ({ ...trackToRow(t), position: i }));
  const p = await prisma.playlist.create({
    data: { userId, name, description: description || null, coverImage: coverImage || null, tracks: { create: rows } },
    include: { _count: { select: { tracks: true } } },
  });
  return playlistSummary(p);
}

export async function getPlaylist(userId, id) {
  const p = await prisma.playlist.findFirst({
    where: { id, userId },
    include: { tracks: { orderBy: { position: "asc" } } },
  });
  if (!p) throw new HttpError(404, "Playlist not found");
  return {
    ...playlistSummary(p),
    duration: p.tracks.reduce((s, t) => s + t.duration, 0),
    tracks: p.tracks.map((t) => ({ ...rowToTrack(t), addedAt: t.addedAt })),
  };
}

export async function updatePlaylist(userId, id, data) {
  await ownedPlaylist(userId, id);
  const p = await prisma.playlist.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description || null }),
      ...(data.coverImage !== undefined && { coverImage: data.coverImage || null }),
    },
    include: { _count: { select: { tracks: true } } },
  });
  return playlistSummary(p);
}

export async function deletePlaylist(userId, id) {
  await ownedPlaylist(userId, id);
  await prisma.playlist.delete({ where: { id } });
}

export async function addTracksToPlaylist(userId, id, tracks) {
  await ownedPlaylist(userId, id);
  return prisma.$transaction(async (tx) => {
    const existing = await tx.playlistTrack.findMany({ where: { playlistId: id }, select: { trackId: true, position: true } });
    const have = new Set(existing.map((e) => e.trackId));
    let pos = existing.reduce((m, e) => Math.max(m, e.position), -1) + 1;
    const fresh = [];
    for (const t of tracks) {
      if (have.has(t.id)) continue;
      have.add(t.id);
      fresh.push({ ...trackToRow(t), playlistId: id, position: pos++ });
    }
    if (existing.length + fresh.length > PLAYLIST_TRACK_LIMIT) throw new HttpError(400, "Playlists can hold up to 1000 tracks.");
    if (fresh.length) await tx.playlistTrack.createMany({ data: fresh });
    await tx.playlist.update({ where: { id }, data: { updatedAt: new Date() } });
    return { added: fresh.length, skipped: tracks.length - fresh.length };
  });
}

export async function removeTrackFromPlaylist(userId, id, trackId) {
  await ownedPlaylist(userId, id);
  await prisma.$transaction(async (tx) => {
    await tx.playlistTrack.deleteMany({ where: { playlistId: id, trackId } });
    const rest = await tx.playlistTrack.findMany({ where: { playlistId: id }, orderBy: { position: "asc" }, select: { id: true } });
    await Promise.all(rest.map((r, i) => tx.playlistTrack.update({ where: { id: r.id }, data: { position: i } })));
    await tx.playlist.update({ where: { id }, data: { updatedAt: new Date() } });
  });
}

/** Reorder: `order` is the full list of trackIds in their new order. */
export async function reorderPlaylist(userId, id, order) {
  await ownedPlaylist(userId, id);
  await prisma.$transaction(async (tx) => {
    const rows = await tx.playlistTrack.findMany({ where: { playlistId: id }, select: { id: true, trackId: true } });
    const byTrack = new Map(rows.map((r) => [r.trackId, r.id]));
    if (order.length !== rows.length || !order.every((t) => byTrack.has(t)) || new Set(order).size !== order.length) {
      throw new HttpError(409, "The playlist changed. Refresh and try again.");
    }
    // Two passes avoid transient position collisions.
    await Promise.all(order.map((t, i) => tx.playlistTrack.update({ where: { id: byTrack.get(t) }, data: { position: i + 100000 } })));
    await Promise.all(order.map((t, i) => tx.playlistTrack.update({ where: { id: byTrack.get(t) }, data: { position: i } })));
    await tx.playlist.update({ where: { id }, data: { updatedAt: new Date() } });
  });
}

// ---------------- favorites ----------------
export async function listFavorites(userId, type, { skip = 0, take = 50 } = {}) {
  const where = { userId };
  const orderBy = { createdAt: "desc" };
  if (type === "tracks") {
    const [rows, total] = await Promise.all([prisma.favoriteTrack.findMany({ where, orderBy, skip, take }), prisma.favoriteTrack.count({ where })]);
    return { items: rows.map((r) => ({ ...rowToTrack(r), favoritedAt: r.createdAt })), total };
  }
  if (type === "albums") {
    const [rows, total] = await Promise.all([prisma.favoriteAlbum.findMany({ where, orderBy, skip, take }), prisma.favoriteAlbum.count({ where })]);
    return {
      items: rows.map((r) => ({
        id: r.albumId,
        title: r.title,
        artist: { id: r.artistId, name: r.artistName },
        cover: r.cover,
        coverSmall: r.cover,
        favoritedAt: r.createdAt,
      })),
      total,
    };
  }
  const [rows, total] = await Promise.all([prisma.favoriteArtist.findMany({ where, orderBy, skip, take }), prisma.favoriteArtist.count({ where })]);
  return { items: rows.map((r) => ({ id: r.artistId, name: r.name, picture: r.picture, pictureSmall: r.picture, favoritedAt: r.createdAt })), total };
}

export async function addFavorite(userId, type, item) {
  if (type === "track") {
    const row = trackToRow(item);
    await prisma.favoriteTrack.upsert({
      where: { userId_trackId: { userId, trackId: row.trackId } },
      create: { userId, ...row },
      update: {},
    });
  } else if (type === "album") {
    await prisma.favoriteAlbum.upsert({
      where: { userId_albumId: { userId, albumId: item.id } },
      create: {
        userId,
        albumId: item.id,
        title: item.title.slice(0, 255),
        artistId: item.artist?.id || null,
        artistName: (item.artist?.name || "Unknown artist").slice(0, 255),
        cover: safeCover(item.coverSmall) || safeCover(item.cover),
      },
      update: {},
    });
  } else {
    await prisma.favoriteArtist.upsert({
      where: { userId_artistId: { userId, artistId: item.id } },
      create: { userId, artistId: item.id, name: item.name.slice(0, 255), picture: safeCover(item.pictureSmall) || safeCover(item.picture) },
      update: {},
    });
  }
}

export async function removeFavorite(userId, type, id) {
  const model = { track: prisma.favoriteTrack, album: prisma.favoriteAlbum, artist: prisma.favoriteArtist }[type];
  const field = { track: "trackId", album: "albumId", artist: "artistId" }[type];
  const { count } = await model.deleteMany({ where: { userId, [field]: id } });
  return count;
}

// ---------------- history ----------------
export async function recordPlay(userId, track) {
  const row = trackToRow(track);
  // Collapse rapid repeats of the same track (e.g. skipping back and forth).
  const last = await prisma.recentlyPlayed.findFirst({ where: { userId }, orderBy: { playedAt: "desc" } });
  if (last && last.trackId === row.trackId && Date.now() - last.playedAt.getTime() < 60_000) return last;
  const entry = await prisma.recentlyPlayed.create({ data: { userId, ...row } });
  // Keep history bounded.
  const overflow = await prisma.recentlyPlayed.findMany({
    where: { userId },
    orderBy: { playedAt: "desc" },
    skip: HISTORY_LIMIT,
    select: { id: true },
  });
  if (overflow.length) await prisma.recentlyPlayed.deleteMany({ where: { id: { in: overflow.map((o) => o.id) } } });
  return entry;
}

export async function listHistory(userId, { skip = 0, take = 50 } = {}) {
  const [rows, total] = await Promise.all([
    prisma.recentlyPlayed.findMany({ where: { userId }, orderBy: { playedAt: "desc" }, skip, take }),
    prisma.recentlyPlayed.count({ where: { userId } }),
  ]);
  return { items: rows.map((r) => ({ historyId: r.id, playedAt: r.playedAt, track: rowToTrack(r) })), total };
}

// ---------------- signals for recommendations ----------------
export async function getUserSignals(userId) {
  const [favoriteArtists, favoriteTracks, recentTracks, prefs] = await Promise.all([
    prisma.favoriteArtist.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.favoriteTrack.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.recentlyPlayed.findMany({ where: { userId }, orderBy: { playedAt: "desc" }, take: 150 }),
    prisma.listeningPreference.findUnique({ where: { userId } }),
  ]);
  return {
    favoriteArtists: favoriteArtists.map((a) => ({ artistId: a.artistId, name: a.name })),
    favoriteTracks: favoriteTracks.map((t) => ({ trackId: t.trackId, artistId: t.artistId, artistName: t.artistName })),
    recentTracks: recentTracks.map((t) => ({ trackId: t.trackId, artistId: t.artistId, artistName: t.artistName, playedAt: t.playedAt })),
    favoriteGenres: Array.isArray(prefs?.favoriteGenres) ? prefs.favoriteGenres : [],
    allowExplicit: prefs?.allowExplicit ?? true,
  };
}
