<div align="center">

# Melody

**Spotify-style music discovery app with legal 30-second previews, playlists, synced lyrics and recommendations.**

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white) ![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=white) ![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white) ![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=flat-square&logo=framer&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=white)

</div>

---
Melody is a music discovery app with a dark, Spotify-style interface. You can search
Deezer and iTunes, play the legal 30-second previews those services publish, build
playlists, save favorites, read synced lyrics and get rule-based recommendations.

- **Frontend:** Next.js 16 (App Router, JavaScript/JSX), Tailwind CSS v4, Framer Motion, Lucide icons, Zustand, SWR
- **Backend:** Next.js route handlers, Prisma ORM, MySQL (MariaDB also works)
- **Auth:** Auth.js (NextAuth v5) with email + password, bcrypt hashes and JWT sessions in an HTTP-only cookie
- **Music data:** Deezer, iTunes Search, MusicBrainz and LRCLIB

---

## Features

| Area | What works |
| --- | --- |
| **Home** | Time-of-day greeting, quick picks from recent plays, a "Made for you" section, trending tracks, featured albums, popular artists and playlists, new releases, genre shortcuts |
| **Explore** | Genre grid, pages per genre (chart, artists, albums, playlists, new releases), Top 40, top albums and artists |
| **Search** | Debounced search-as-you-type, live suggestions, search history (saved to the account when signed in, otherwise on the device), tabs for All, Songs, Artists, Albums and Playlists, filters (provider, artist, album, genre), "Load more" pagination, skeletons, empty and error states, notes when a provider falls back |
| **Player** | A persistent global player that keeps playing across page changes. Play/pause, next/previous, seek, volume and mute, shuffle, repeat all/one, a queue you can reorder (drag or ↑/↓ buttons), play next, add to queue, mini player, full-screen player, OS media keys (Media Session API) and keyboard shortcuts |
| **Playback robustness** | Only tracks with a real preview can be played. Expired signed Deezer URLs are fetched again automatically, failed tracks are marked unavailable and skipped, there is offline detection, and playback pauses after repeated failures |
| **Playlists** | Create, rename, add a description, upload a cover image, delete, add and remove tracks (duplicates are skipped), reorder by drag or keyboard, play, shuffle, search and add songs inside a playlist, copy a public Deezer playlist |
| **Favorites** | Songs, albums and artists ("Follow"), with a tabbed Favorites page |
| **Recently played** | History grouped by day with play dates; you can clear it. Kept on the device for guests and in the database for signed-in users |
| **Artist pages** | Hero image, popular tracks, discography split into albums and singles/EPs, related artists, and MusicBrainz details (origin, active years, genres, official links) |
| **Album pages** | Cover, artist, release date, track listing, total duration, play/shuffle/save, MusicBrainz release-group data, more by the artist |
| **Lyrics** | Lyrics from LRCLIB. Synced lyrics highlight and auto-scroll; plain lyrics are shown as a fallback, and missing lyrics get a clear message. See the note on previews below |
| **Recommendations** | A transparent, rule-based engine. Every item says why it was picked ("Because you like X", "Popular in Electro", …) |
| **Auth & profile** | Sign up, log in, log out, forgot and reset password (single-use hashed tokens that expire after 1 hour), change password, profile with avatar, bio and country, genre preferences and an explicit-content filter |
| **Quality** | Responsive desktop, tablet and mobile layouts (bottom nav, swipe-up mini player), accessible controls (labels, focus rings, keyboard menus, focus-trapped dialogs, skip link), server-rendered SEO pages with metadata, Open Graph and JSON-LD, robots.txt and sitemap, error boundaries, artwork that falls back to a generated tile so images never show broken |

### About previews and lyrics
Deezer and iTunes publish **30-second previews**. Melody plays only those; it never
invents stream URLs or works around DRM. Previews are excerpts, and neither provider
says where in the song the excerpt starts. Synced lyrics therefore start unaligned:
**tap the line you're hearing** to sync them. The offset is saved per track on the device.

---

## Getting started

### 1. Prerequisites
- Node.js 20.9 or newer
- MySQL 8+ or MariaDB 10.6+

### 2. Install and configure
```bash
npm install
```
```bash
cp .env.example .env
```
Edit `.env`:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | `mysql://USER:PASSWORD@HOST:3306/DB` |
| `AUTH_SECRET` | Long random string (`openssl rand -base64 32`) |
| `APP_URL` | Public base URL, used in password-reset links and SEO metadata |
| `MUSIC_USER_AGENT` | Identifies your deployment to MusicBrainz and LRCLIB, as their terms ask, e.g. `Melody/1.0 ( https://your-domain )` |
| `SMTP_*`, `EMAIL_FROM` | Optional. Without them, reset links are written to the server log |
| `ITUNES_COUNTRY` | Optional storefront, default `US` |

### 3. Create the database schema and seed it
```bash
npm run db:migrate
```
```bash
npm run db:seed
```
The seed creates a demo account, **demo@melody.app / melody123**, with genre
preferences, a followed artist and a "Melody Starter" playlist built from the live
Deezer chart.

### 4. Run
```bash
npm run dev
```
Open http://localhost:3000. You can browse and play previews without an account.

> **Behind a corporate/agent HTTPS proxy?** Node's built-in `fetch` ignores `HTTPS_PROXY`
> unless you start the server with `NODE_USE_ENV_PROXY=1` (Node ≥ 22.21).

### Scripts
| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server (`build` runs `prisma generate` first) |
| `npm test` | Unit tests (Vitest): LRC parsing, ID validation, recommendation scoring, player queue logic |
| `npm run test:api` | API smoke test against a running server (`BASE_URL`, default `http://localhost:3000`): auth, playlists, favorites, history, preferences, password reset, search filters |
| `npm run lint` | ESLint (Next.js core-web-vitals rules) |
| `npm run db:migrate` | Apply migrations (`prisma migrate deploy`) |
| `npm run db:migrate:dev` | Create a new migration after editing `prisma/schema.prisma` |
| `npm run db:seed` | Seed demo data |

---

## Architecture

```
prisma/
  schema.prisma            MySQL schema (users, profiles, playlists, favorites, history, preferences, search history, reset tokens)
  migrations/              SQL migrations
  seed.mjs                 Demo data
src/
  auth.js                  Auth.js config (credentials provider, JWT session, login rate limit)
  lib/
    http.js                Provider fetch: timeouts, retries + backoff, per-provider token-bucket rate limits
    cache.js               In-process LRU cache with TTL, stale-on-error fallback and in-flight de-duplication
    ids.js                 Provider-prefixed catalog IDs (dz-123, it-456, mb-<uuid>)
    api.js                 Route helpers: JSON + Cache-Control, error mapping, requireUser, pagination
    validation.js          Zod schemas shared by routes
    rate-limit.js          Limiter for auth endpoints
  services/
    deezer.service.js      Search, charts, genres, artists, albums, playlists, previews → normalized shapes
    itunes.service.js      Song/album/artist search & lookup, artwork, previews → normalized shapes
    musicbrainz.service.js Artist profile, release-group and recording enrichment (1 req/s)
    lyrics.service.js      LRCLIB get + search fallback, LRC parser
    music-search.service.js  Provider-agnostic facade: merge, de-dupe, filters, fallbacks, ID dispatch
    recommendation.service.js Rule-based engine behind a pluggable ENGINES registry
    library.service.js     Prisma persistence for playlists, favorites, history, signals
  store/                   Zustand stores: player (queue/state), library (favorites index), ui, local history
  components/
    player/                AudioEngine (the single <audio>), PlayerBar, MiniPlayer, NowPlaying, Lyrics, Queue, RightPanel
    layout/                AppShell, Sidebar, TopBar, MobileNav, shortcuts, auth prompt
    music/                 TrackList, TrackMenu, MediaCard, Section shelves, collection headers/actions
    views/                 Page-level client views
  app/                     Routes (pages + /api route handlers)
tests/                     Vitest unit tests
```

### One track format
Every provider's data is converted to the same shapes, for example a track:
```js
{ id: "dz-3135556", provider: "deezer", title, artist: { id, name },
  album: { id, title, cover, coverSmall }, duration, previewUrl /* or null */,
  explicit, isrc, link }
```
The database stores **only external IDs and a small display snapshot** (title, artist,
cover, duration, `hasPreview`). It never stores signed preview URLs. When a saved
track is played, the player asks `/api/music/track/:id` for a fresh preview.

### Provider strategy
- **Deezer** is the primary catalog: search, charts, genres, artists, albums, playlists and previews.
- **iTunes** is merged into song, album and artist search on page 1, and it is the fallback when Deezer fails (search and trending). Apple allows about 20 calls a minute, so iTunes results are cached for 30 minutes and up to 10 calls in a burst are allowed.
- **MusicBrainz** adds artist, album and recording metadata. Requests are serialized at 1 per second and cached for a day; cached data is still served for up to a week if MusicBrainz fails.
- **LRCLIB** supplies lyrics: an exact match first, then search, filtered by duration.
- All provider responses are cached in memory. Public API responses also send `s-maxage` headers so a CDN such as Vercel's can cache them. Personal data is sent `private, no-store`.

### Recommendations
`recommendation.service.js` scores artist affinity as **favorite artist ×5**, **favorite
track ×3** and **recent play ×1**, with a 14-day half-life on plays. It then builds sections:
1. "Because you like X": top tracks from Deezer-related artists
2. "Fans of X also like": the related artists
3. "Deeper cuts": popular tracks by your top artists that you haven't played yet
4. "Popular in {genre}": from the genres you picked
5. "Trending": cold start or top-up

Results include only playable tracks. Tracks you already know are skipped, no artist
appears more than twice per section, and the explicit filter is respected. Guests get
the same engine seeded from history on their device.

To add an AI engine, register a function in `ENGINES` with the same
`(signals, options) => { sections, seeds }` contract.

---

## API reference

All responses are JSON. Errors are returned as `{ error }` with the matching HTTP
status: 400 for validation, 401 when not signed in, 404, 409, 429 or 503 when a provider is down.

**Catalog (public)**
| Method & path | Notes |
| --- | --- |
| `GET /api/music/search?q=&type=all\|tracks\|artists\|albums\|playlists&provider=all\|deezer\|itunes&artist=&album=&genre=&page=&limit=` | Merged and de-duplicated, with `providers` status and `notes` |
| `GET /api/music/trending?genre=0&limit=20` | Charts and new releases, with an iTunes fallback |
| `GET /api/music/track/:id[?enrich=1]` | Fresh track and preview URL; `enrich` adds MusicBrainz recording data |
| `GET /api/music/artist/:id` | Artist, top tracks, albums, singles and related artists |
| `GET /api/music/artist/:id/about?name=` | MusicBrainz artist profile |
| `GET /api/music/album/:id[?enrich=1]` | Album, tracks, duration and more by the artist |
| `GET /api/music/playlist/:id` | Public Deezer playlist |
| `GET /api/music/genres`, `GET /api/music/genres/:id` | Genres and a genre's page data |
| `GET /api/music/lyrics?artist=&track=&album=&duration=` | `{ found, synced[], plain, instrumental, source }` |
| `GET /api/music/recommendations[?artists=id~Name,…]` | Personalized when signed in; guests pass local seeds |

**Personal (requires sign-in)**
| Method & path | Notes |
| --- | --- |
| `GET/POST /api/playlists` | List (paginated) or create (with optional tracks) |
| `GET/PUT/DELETE /api/playlists/:id` | Read, rename/description/cover, delete |
| `POST/PUT/DELETE /api/playlists/:id/tracks` | Add tracks (skips duplicates), reorder (`{ order: [trackId] }`), remove (`?trackId=`) |
| `GET/POST /api/favorites` | `?type=tracks\|albums\|artists`; body `{ type: "track"\|"album"\|"artist", item }` |
| `DELETE /api/favorites/:id?type=` | `:id` is the catalog ID |
| `GET/POST/DELETE /api/history` | List, record a play, clear |
| `GET/POST/DELETE /api/search-history` | |
| `GET/PUT /api/me`, `PUT /api/me/password`, `GET/PUT /api/me/preferences`, `GET /api/me/library` | Profile, password, preferences and the library index |
| `POST /api/auth/register`, `/api/auth/forgot-password`, `/api/auth/reset-password` | Rate-limited per IP; sign-in itself goes through Auth.js |

---

## Keyboard shortcuts
`Space`/`K` play or pause · `Shift+→`/`Shift+←` next or previous · `→`/`←` seek 5 s ·
`↑`/`↓` volume · `M` mute · `S` shuffle · `R` repeat · `Q` queue · `L` lyrics ·
`F` full-screen player · `/` search · `?` help

---

## Deployment

**Vercel (app and API) + a managed MySQL database.** No separate Express server is needed.

1. Create a MySQL database with a provider such as PlanetScale, Aiven, Railway, AWS RDS or DigitalOcean.
2. Import the repository into Vercel and set `DATABASE_URL`, `AUTH_SECRET`, `APP_URL`, `MUSIC_USER_AGENT` and, optionally, `SMTP_*`.
3. Run migrations against production once, and again whenever the schema changes:
   ```bash
   DATABASE_URL="mysql://…" npx prisma migrate deploy
   ```
   You can also put `prisma migrate deploy && next build` in Vercel's build command.
4. Deploy. `postinstall` generates the Prisma client.

**Render / any Node host:** run `npm run build`, then `npm start`, with the same environment variables.

### Production notes
- The rate limiters and the provider cache live in memory, one copy per instance. If you run several instances, back them with Redis or similar.
- Avatars and playlist covers are resized in the browser, then stored as data URLs of about 150 KB or less in MEDIUMTEXT columns. That keeps deployment simple. For large scale, move them to object storage such as S3 or Vercel Blob.
- Password-reset emails need SMTP settings. Without them, the link appears in the server log.

---

## Development phases

| Phase | Delivered |
| --- | --- |
| 1. Setup & design system | Next.js 16 JS scaffold, Tailwind theme (charcoal and violet palette), Geist fonts, linting, folder structure |
| 2. Layout & navigation | Sidebar, top bar, mobile bottom nav, right panel, player bar, mini player |
| 3. API integrations | Deezer, iTunes, MusicBrainz and LRCLIB services, normalization, cache, rate limits, fallbacks |
| 4. Search & discovery | Search with suggestions, history, filters and pagination; Home; Explore; genre pages |
| 5. Global player | Zustand store and AudioEngine, queue, shuffle and repeat, Media Session, shortcuts, error recovery |
| 6. Library | Playlists (CRUD, cover, reorder), favorites, recently played, library overview |
| 7. Lyrics, artists & albums | Synced lyrics UI, server-rendered artist, album and playlist pages with SEO metadata |
| 8. Auth & persistence | Auth.js credentials, register, reset password, profile, Prisma/MySQL migrations and seed |
| 9. Recommendations | Rule-based, explainable engine; guest and account signals; preferences |
| 10. Testing & optimization | Unit tests, API smoke test, browser checks of the playback flows on desktop and mobile, production build, caching headers |

## Known limitations
- Only 30-second previews can be played; there are no full-length streams.
- Synced lyrics need a one-tap manual alignment, because the preview's position in the song is unknown.
- MusicBrainz provides structured facts, not written biographies, so "About" shows origin, years, genres and links.
- The iTunes API has no artist images. iTunes artists borrow a picture and related artists from Deezer when the name matches exactly.
- Playlists are private to their owner; there is no public sharing yet.
- Sign-in is email and password only. You can add OAuth providers in `src/auth.js`.

---

## 👩‍💻 Author

**Riham Awol**: Full-Stack Developer

[![GitHub](https://img.shields.io/badge/GitHub-Riham--Awol-181717?style=flat-square&logo=github)](https://github.com/Riham-Awol) [![Portfolio](https://img.shields.io/badge/Portfolio-Visit-E11D48?style=flat-square&logo=googlechrome&logoColor=white)](https://portfolio-psi-five-pybfliaesh.vercel.app)
