/**
 * External catalog IDs are prefixed with their provider so one ID format can
 * flow through the whole app: "dz-123" (Deezer), "it-456" (iTunes),
 * "mb-<uuid>" (MusicBrainz).
 */
export const PROVIDERS = { dz: "deezer", it: "itunes", mb: "musicbrainz" };
const PREFIX = { deezer: "dz", itunes: "it", musicbrainz: "mb" };

export function makeId(provider, rawId) {
  if (rawId === undefined || rawId === null || rawId === "") return null;
  return `${PREFIX[provider]}-${rawId}`;
}

export function parseId(id) {
  if (typeof id !== "string") return null;
  const m = /^(dz|it|mb)-([A-Za-z0-9-]{1,64})$/.exec(id);
  if (!m) return null;
  const provider = PROVIDERS[m[1]];
  const raw = m[2];
  if ((provider === "deezer" || provider === "itunes") && !/^\d+$/.test(raw)) return null;
  if (provider === "musicbrainz" && !/^[0-9a-f-]{36}$/.test(raw)) return null;
  return { provider, raw };
}

export function isValidId(id) {
  return parseId(id) !== null;
}
