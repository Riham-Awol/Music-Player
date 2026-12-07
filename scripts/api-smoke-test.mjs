// Usage: start the app (npm run dev), then: npm run test:api
// Creates a throwaway account and exercises the personal + catalog APIs.
const B = process.env.BASE_URL || "http://localhost:3000";
const jar = new Map();
const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
async function req(path, { method = "GET", body, form } = {}) {
  const headers = { cookie: cookie() };
  let payload;
  if (form) { headers["content-type"] = "application/x-www-form-urlencoded"; payload = new URLSearchParams(form).toString(); }
  else if (body !== undefined) { headers["content-type"] = "application/json"; payload = JSON.stringify(body); }
  const res = await fetch(B + path, { method, headers, body: payload, redirect: "manual" });
  for (const c of res.headers.getSetCookie()) { const [kv] = c.split(";"); const i = kv.indexOf("="); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
  let data = null; try { data = await res.json(); } catch {}
  return { status: res.status, data };
}
const ok = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"} ${msg}`); if (!cond) process.exitCode = 1; };
const email = `api${Date.now()}@example.com`;

let r = await req("/api/auth/register", { method: "POST", body: { name: "Api", email, password: "short" } });
ok(r.status === 400, `weak password rejected (${r.data?.error})`);
r = await req("/api/auth/register", { method: "POST", body: { name: "Api", email, password: "melody123" } });
ok(r.status === 201, "register");
r = await req("/api/auth/register", { method: "POST", body: { name: "Api", email, password: "melody123" } });
ok(r.status === 409, "duplicate email rejected");

const { data: { csrfToken } } = await req("/api/auth/csrf");
r = await req("/api/auth/callback/credentials", { method: "POST", form: { csrfToken, email, password: "wrongpass1" } });
r = await req("/api/auth/session");
ok(!r.data?.user, "wrong password -> no session");
const c2 = (await req("/api/auth/csrf")).data.csrfToken;
await req("/api/auth/callback/credentials", { method: "POST", form: { csrfToken: c2, email, password: "melody123" } });
r = await req("/api/auth/session");
ok(r.data?.user?.email === email, "login creates session");

const album = (await req("/api/music/album/dz-302127")).data.album;
const pick = (t) => ({ id: t.id, title: t.title, artist: t.artist, album: { id: t.album.id, title: t.album.title, cover: t.album.cover, coverSmall: t.album.coverSmall }, duration: t.duration, hasPreview: !!t.previewUrl });
const [t1, t2, t3] = album.tracks.map(pick);

r = await req("/api/playlists", { method: "POST", body: { name: "API list", tracks: [t1, t2] } });
ok(r.status === 201 && r.data.playlist.trackCount === 2, "create playlist with tracks");
const pid = r.data.playlist.id;
r = await req(`/api/playlists/${pid}/tracks`, { method: "POST", body: { tracks: [t2, t3] } });
ok(r.data.added === 1 && r.data.skipped === 1, "add tracks skips duplicates");
r = await req(`/api/playlists/${pid}/tracks`, { method: "PUT", body: { order: [t3.id, t1.id, t2.id] } });
ok(r.status === 200, "reorder");
r = await req(`/api/playlists/${pid}`);
ok(r.data.playlist.tracks.map((t) => t.id).join() === [t3.id, t1.id, t2.id].join(), "order persisted");
ok(r.data.playlist.tracks[0].previewUrl === null && r.data.playlist.tracks[0].hasPreview === true, "stored tracks keep no signed URL but are marked playable");
r = await req(`/api/playlists/${pid}/tracks`, { method: "PUT", body: { order: [t1.id] } });
ok(r.status === 409, "stale reorder rejected");
r = await req(`/api/playlists/${pid}/tracks?trackId=${t1.id}`, { method: "DELETE" });
r = await req(`/api/playlists/${pid}`);
ok(r.data.playlist.tracks.length === 2 && r.data.playlist.tracks.map((t) => t.position ?? 0), "remove track");
r = await req(`/api/playlists/${pid}`, { method: "PUT", body: { name: "Renamed", coverImage: "data:image/png;base64,iVBORw0KGgo=" } });
ok(r.data.playlist.name === "Renamed" && r.data.playlist.coverImage, "rename + cover");
r = await req(`/api/playlists/${pid}`, { method: "PUT", body: { coverImage: "javascript:alert(1)" } });
ok(r.status === 400, "bad cover rejected");

r = await req("/api/favorites", { method: "POST", body: { type: "track", item: t1 } });
ok(r.status === 201, "favorite track");
r = await req("/api/favorites", { method: "POST", body: { type: "artist", item: { id: "dz-27", name: "Daft Punk", picture: null } } });
ok(r.status === 201, "follow artist");
r = await req("/api/favorites", { method: "POST", body: { type: "album", item: { id: album.id, title: album.title, artist: album.artist, cover: album.cover } } });
ok(r.status === 201, "favorite album");
r = await req("/api/me/library");
ok(r.data.favoriteTrackIds.includes(t1.id) && r.data.favoriteArtistIds.includes("dz-27") && r.data.playlists.length === 1, "library index");
r = await req(`/api/favorites/${t1.id}?type=track`, { method: "DELETE" });
ok(r.status === 200, "unfavorite");
r = await req(`/api/favorites/${t1.id}?type=track`, { method: "DELETE" });
ok(r.status === 404, "unfavorite twice -> 404");
r = await req("/api/favorites", { method: "POST", body: { type: "track", item: { ...t1, id: "bad-id" } } });
ok(r.status === 400, "invalid id rejected");

r = await req("/api/history", { method: "POST", body: { track: t2 } });
r = await req("/api/history", { method: "POST", body: { track: t2 } });
r = await req("/api/history", { method: "POST", body: { track: t3 } });
r = await req("/api/history");
ok(r.data.total === 2, `history collapses rapid repeats (total=${r.data.total})`);

r = await req("/api/me/preferences", { method: "PUT", body: { favoriteGenres: [{ id: 106, name: "Electro" }], allowExplicit: false } });
ok(r.data.allowExplicit === false, "preferences");
r = await req("/api/music/recommendations");
ok(r.data.seeds.some((s) => s.id === "dz-27") && r.data.sections.length > 0, `recommendations seeded by Daft Punk (${r.data.sections.map((s) => s.title).join(" / ")})`);
ok(r.data.sections.filter((s) => s.kind === "tracks").every((s) => s.items.every((t) => !t.explicit && t.previewUrl && t.reason)), "recs: playable, non-explicit, with reasons");

r = await req("/api/search-history", { method: "POST", body: { query: "daft punk" } });
r = await req("/api/search-history");
ok(r.data.items[0]?.query === "daft punk", "search history");

r = await req("/api/me/password", { method: "PUT", body: { currentPassword: "nope", newPassword: "melody456" } });
ok(r.status === 400, "password change requires current password");
r = await req("/api/me/password", { method: "PUT", body: { currentPassword: "melody123", newPassword: "melody456" } });
ok(r.status === 200, "password changed");

r = await req("/api/auth/forgot-password", { method: "POST", body: { email } });
ok(r.status === 200, "forgot password (known)");
r = await req("/api/auth/forgot-password", { method: "POST", body: { email: "nobody@example.com" } });
ok(r.status === 200 && /If an account exists/.test(r.data.message), "forgot password (unknown) same response");
r = await req("/api/auth/reset-password", { method: "POST", body: { token: "x".repeat(40), password: "melody789" } });
ok(r.status === 400, "bad reset token rejected");

r = await req(`/api/playlists/${pid}`, { method: "DELETE" });
ok(r.status === 200, "delete playlist");
r = await req(`/api/playlists/${pid}`);
ok(r.status === 404, "deleted playlist 404");

jar.clear();
r = await req("/api/playlists");
ok(r.status === 401, "guest -> 401 on personal API");
r = await req("/api/music/track/dz-999999999999");
ok(r.status === 404, "unknown track 404");
r = await req("/api/music/track/xx-1");
ok(r.status === 400, "malformed id 400");
r = await req("/api/music/search?q=adele&type=albums&provider=itunes");
ok(r.data.items.length > 0 && r.data.items.every((a) => a.provider === "itunes"), "itunes-only album search");
r = await req("/api/music/search?q=hello&type=tracks&artist=adele");
ok(r.data.items.length > 0 && r.data.items.every((t) => /adele/i.test(t.artist.name)), "artist filter");
console.log("email used:", email);
