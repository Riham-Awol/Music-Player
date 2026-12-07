/** Client + server helpers around the normalized track shape. */
export function isPlayable(track) {
  return !!track && !!(track.previewUrl || track.hasPreview);
}

export function providerLabel(p) {
  return { deezer: "Deezer", itunes: "Apple Music / iTunes", musicbrainz: "MusicBrainz" }[p] || p || "";
}

/** Strip a track to what the API needs to save it (no signed URLs persisted). */
export function trackPayload(t) {
  return {
    id: t.id,
    title: t.title,
    artist: { id: t.artist?.id || null, name: t.artist?.name || "Unknown artist" },
    album: t.album ? { id: t.album.id || null, title: t.album.title || null, cover: t.album.cover || null, coverSmall: t.album.coverSmall || null } : null,
    duration: Math.round(t.duration || 0),
    hasPreview: isPlayable(t),
  };
}
