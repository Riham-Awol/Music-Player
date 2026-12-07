"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import { Search, X, SlidersHorizontal, Clock, Music2, User, Disc3, ListMusic, Loader2, Info } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { useSearchHistory } from "@/hooks/useSearchHistory";
import TrackList from "@/components/music/TrackList";
import MediaCard from "@/components/music/MediaCard";
import Section, { ShelfItem } from "@/components/music/Section";
import Artwork from "@/components/ui/Artwork";
import { PlayButton } from "@/components/ui/Buttons";
import { TrackListSkeleton, CardGridSkeleton, CardRowSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { usePlayer } from "@/store/player";
import { toast } from "@/store/ui";
import GenreGrid from "@/components/music/GenreGrid";

const TABS = [
  { id: "all", label: "All" },
  { id: "tracks", label: "Songs" },
  { id: "artists", label: "Artists" },
  { id: "albums", label: "Albums" },
  { id: "playlists", label: "Playlists" },
];
const PAGE = 20;

function buildQuery(params) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  return sp.toString();
}

export default function SearchView() {
  const router = useRouter();
  const sp = useSearchParams();
  const urlQ = sp.get("q") || "";
  const type = TABS.some((t) => t.id === sp.get("type")) ? sp.get("type") : "all";
  const filters = {
    provider: sp.get("provider") || "",
    artist: sp.get("artist") || "",
    album: sp.get("album") || "",
    genre: sp.get("genre") || "",
  };
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const [input, setInput] = useState(urlQ);
  const [focused, setFocused] = useState(false);
  const [showFilters, setShowFilters] = useState(activeFilterCount > 0);
  const debounced = useDebounce(input.trim(), 350);
  const history = useSearchHistory();
  const inputRef = useRef(null);
  const boxRef = useRef(null);

  // Keep URL in sync with the debounced input (replace: no history spam).
  useEffect(() => {
    if (debounced === urlQ) return;
    const next = buildQuery({ q: debounced, type: type !== "all" ? type : "", ...filters });
    router.replace(`/search${next ? `?${next}` : ""}`, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  // Sync input when navigating to a different ?q (e.g. from the top bar).
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    if (input.trim() !== urlQ) setInput(urlQ);
  }

  // Remember searches that the user settles on.
  useEffect(() => {
    if (!urlQ) return;
    const t = setTimeout(() => history.add(urlQ), 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQ]);

  const setParam = (patch) => {
    const next = buildQuery({ q: urlQ, type: type !== "all" ? type : "", ...filters, ...patch });
    router.replace(`/search${next ? `?${next}` : ""}`, { scroll: false });
  };

  const commit = (q) => {
    setInput(q);
    setFocused(false);
    inputRef.current?.blur();
    const next = buildQuery({ q, type: type !== "all" ? type : "", ...filters });
    router.replace(`/search?${next}`, { scroll: false });
    history.add(q);
  };

  // Suggestions while typing.
  const sugKey = focused && input.trim().length >= 2 ? `/api/music/search?${buildQuery({ q: input.trim(), type: "all", limit: "4" })}` : null;
  const debouncedSugKey = useDebounce(sugKey, 220);
  const { data: sug, isLoading: sugLoading } = useSWR(debouncedSugKey, { keepPreviousData: true });

  useEffect(() => {
    const onDown = (e) => !boxRef.current?.contains(e.target) && setFocused(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const showHistory = focused && !input.trim() && history.items.length > 0;
  const showSuggestions = focused && input.trim().length >= 2 && (sug || sugLoading);

  return (
    <div className="pt-1">
      <div ref={boxRef} className="relative max-w-2xl">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) commit(input.trim());
          }}
        >
          <label className="flex items-center gap-3 rounded-full bg-white/[0.08] px-5 py-3 ring-white/40 transition focus-within:bg-white/[0.12] focus-within:ring-2">
            <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
            <span className="sr-only">Search songs, artists, albums and playlists</span>
            <input
              ref={inputRef}
              type="search"
              autoFocus={!urlQ}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => setFocused(true)}
              onKeyDown={(e) => e.key === "Escape" && setFocused(false)}
              placeholder="What do you want to listen to?"
              maxLength={120}
              role="combobox"
              aria-controls="search-popup"
              aria-autocomplete="list"
              aria-expanded={!!(showHistory || showSuggestions)}
              className="w-full bg-transparent text-base outline-none placeholder:text-subtle [&::-webkit-search-cancel-button]:hidden"
            />
            {input && (
              <button type="button" onClick={() => { setInput(""); inputRef.current?.focus(); }} aria-label="Clear search" className="text-muted hover:text-white">
                <X className="h-5 w-5" />
              </button>
            )}
          </label>
        </form>

        {(showHistory || showSuggestions) && (
          <div id="search-popup" className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl bg-elevated shadow-2xl ring-1 ring-white/10" role="listbox" aria-label={showHistory ? "Recent searches" : "Suggestions"}>
            {showHistory && (
              <div className="p-2">
                <div className="flex items-center justify-between px-2 py-1 text-xs font-bold uppercase tracking-wider text-subtle">
                  Recent searches
                  <button onClick={() => history.clear()} className="normal-case tracking-normal text-muted hover:text-white">Clear all</button>
                </div>
                {history.items.slice(0, 8).map((h) => (
                  <div key={h.id} className="group flex items-center rounded-md hover:bg-white/10">
                    <button role="option" aria-selected="false" onClick={() => commit(h.query)} className="flex flex-1 items-center gap-3 px-2 py-2 text-left text-sm">
                      <Clock className="h-4 w-4 text-muted" /> {h.query}
                    </button>
                    <button onClick={() => history.remove(h)} aria-label={`Remove ${h.query} from history`} className="mr-1 rounded p-1 text-subtle opacity-0 hover:text-white group-hover:opacity-100 focus:opacity-100">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {showSuggestions && <Suggestions data={sug} loading={sugLoading && !sug} onPick={() => setFocused(false)} onQuery={commit} query={input.trim()} />}
          </div>
        )}
      </div>

      {/* Tabs + filters */}
      {urlQ && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setParam({ type: t.id === "all" ? "" : t.id })}
              aria-pressed={type === t.id}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${type === t.id ? "bg-white text-black" : "bg-white/[0.08] hover:bg-white/[0.15]"}`}
            >
              {t.label}
            </button>
          ))}
          <button
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className={`ml-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition ${activeFilterCount ? "bg-accent/20 text-accent-soft" : "bg-white/[0.08] hover:bg-white/[0.15]"}`}
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters{activeFilterCount ? ` (${activeFilterCount})` : ""}
          </button>
        </div>
      )}
      {urlQ && showFilters && <Filters filters={filters} onChange={setParam} />}

      <div className="mt-6">
        {!urlQ ? (
          <>
            <h2 className="mb-4 text-xl font-bold md:text-2xl">Browse all</h2>
            <GenreGrid />
          </>
        ) : type === "all" ? (
          <AllResults q={urlQ} filters={filters} onTab={(t) => setParam({ type: t })} />
        ) : (
          <CategoryResults key={`${urlQ}|${type}|${JSON.stringify(filters)}`} q={urlQ} type={type} filters={filters} />
        )}
      </div>
    </div>
  );
}

function Suggestions({ data, loading, onPick, onQuery, query }) {
  if (loading)
    return (
      <div className="flex items-center gap-2 p-4 text-sm text-muted">
        <Loader2 className="h-4 w-4 animate-spin" /> Searching…
      </div>
    );
  if (!data) return null;
  const items = [
    ...data.artists.slice(0, 2).map((a) => ({ key: a.id, icon: User, img: a.pictureSmall, kind: "artist", label: a.name, sub: "Artist", href: `/artist/${a.id}` })),
    ...data.tracks.slice(0, 4).map((t) => ({ key: t.id, icon: Music2, img: t.album?.coverSmall, kind: "track", label: t.title, sub: `Song · ${t.artist?.name}`, track: t })),
    ...data.albums.slice(0, 2).map((a) => ({ key: a.id, icon: Disc3, img: a.coverSmall, kind: "album", label: a.title, sub: `Album · ${a.artist?.name}`, href: `/album/${a.id}` })),
  ];
  return (
    <div className="p-2">
      <button role="option" aria-selected="false" onClick={() => onQuery(query)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-white/10">
        <Search className="h-4 w-4 text-muted" /> Search for “<span className="font-semibold">{query}</span>”
      </button>
      {items.map((i) =>
        i.href ? (
          <Link key={i.key} href={i.href} onClick={onPick} role="option" aria-selected="false" className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-white/10">
            <Artwork src={i.img} alt={i.label} kind={i.kind} className="h-9 w-9" />
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{i.label}</div>
              <div className="truncate text-xs text-muted">{i.sub}</div>
            </div>
          </Link>
        ) : (
          <button
            key={i.key}
            role="option"
            aria-selected="false"
            onClick={() => {
              onPick();
              if (!usePlayer.getState().playTrack(i.track, undefined, { context: { type: "search", id: query, title: `Search: ${query}`, href: `/search?q=${encodeURIComponent(query)}` } }))
                toast("No preview is available for this track.");
            }}
            className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-white/10"
          >
            <Artwork src={i.img} alt={i.label} kind="track" className="h-9 w-9" />
            <div className="min-w-0">
              <div className="truncate text-sm font-medium">{i.label}</div>
              <div className="truncate text-xs text-muted">{i.sub}</div>
            </div>
          </button>
        )
      )}
    </div>
  );
}

function Filters({ filters, onChange }) {
  const [local, setLocal] = useState(filters);
  const debounced = useDebounce(local, 500);
  useEffect(() => {
    if (JSON.stringify(debounced) !== JSON.stringify(filters)) onChange(debounced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const field = (k, label, placeholder) => (
    <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
      {label}
      <input
        value={local[k]}
        onChange={(e) => setLocal((s) => ({ ...s, [k]: e.target.value }))}
        placeholder={placeholder}
        maxLength={80}
        className="rounded-md bg-white/[0.08] px-3 py-2 text-sm font-normal text-white outline-none ring-accent placeholder:text-subtle focus:ring-2"
      />
    </label>
  );
  return (
    <div className="mt-3 grid gap-3 rounded-xl bg-card/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
        Provider
        <select
          value={local.provider}
          onChange={(e) => setLocal((s) => ({ ...s, provider: e.target.value }))}
          className="rounded-md bg-white/[0.08] px-3 py-2 text-sm font-normal text-white outline-none ring-accent focus:ring-2 [&>option]:bg-elevated"
        >
          <option value="">All providers</option>
          <option value="deezer">Deezer</option>
          <option value="itunes">iTunes</option>
        </select>
      </label>
      {field("artist", "Artist", "e.g. Adele")}
      {field("album", "Album", "e.g. 21")}
      {field("genre", "Genre", "e.g. Pop (iTunes data)")}
      {Object.values(local).some(Boolean) && (
        <button onClick={() => setLocal({ provider: "", artist: "", album: "", genre: "" })} className="justify-self-start text-sm font-semibold text-muted hover:text-white sm:col-span-2 lg:col-span-4">
          Reset filters
        </button>
      )}
    </div>
  );
}

function Notes({ notes }) {
  if (!notes?.length) return null;
  return (
    <div className="mb-4 flex flex-col gap-1">
      {notes.map((n) => (
        <p key={n} className="flex items-center gap-2 text-xs text-muted">
          <Info className="h-3.5 w-3.5 shrink-0" /> {n}
        </p>
      ))}
    </div>
  );
}

function AllResults({ q, filters, onTab }) {
  const { data, error, isLoading, mutate } = useSWR(`/api/music/search?${buildQuery({ q, type: "all", ...filters })}`, { keepPreviousData: true });
  if (error) return <ErrorState error={error} onRetry={() => mutate()} title="Search failed" />;
  if (isLoading && !data)
    return (
      <div className="space-y-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Skeleton className="h-56" />
          <TrackListSkeleton count={4} />
        </div>
        <CardRowSkeleton />
      </div>
    );
  if (!data) return null;
  const empty = !data.tracks.length && !data.artists.length && !data.albums.length && !data.playlists.length;
  if (empty)
    return (
      <EmptyState icon={Search} title={`No results found for “${q}”`}>
        Check the spelling, try fewer filters, or search for something else.
      </EmptyState>
    );
  const ctx = { type: "search", id: q, title: `Search: ${q}`, href: `/search?q=${encodeURIComponent(q)}` };
  return (
    <div className={isLoading ? "opacity-60 transition-opacity" : ""}>
      <Notes notes={data.notes} />
      <div className="mb-10 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {data.top && <TopResult top={data.top} tracks={data.tracks} ctx={ctx} />}
        {data.tracks.length > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xl font-bold md:text-2xl">Songs</h2>
              <button onClick={() => onTab("tracks")} className="text-sm font-semibold text-muted hover:text-white hover:underline">Show all</button>
            </div>
            <TrackList tracks={data.tracks.slice(0, 5)} showAlbum={false} showHeader={false} context={ctx} compact />
          </div>
        )}
      </div>
      {data.artists.length > 0 && (
        <Section title="Artists" action={<ShowAll onClick={() => onTab("artists")} />}>
          {data.artists.map((a) => (
            <ShelfItem key={a.id}>
              <MediaCard kind="artist" id={a.id} title={a.name} subtitle={a.provider === "itunes" ? "Artist · iTunes" : "Artist"} image={a.pictureSmall || a.picture} />
            </ShelfItem>
          ))}
        </Section>
      )}
      {data.albums.length > 0 && (
        <Section title="Albums" action={<ShowAll onClick={() => onTab("albums")} />}>
          {data.albums.map((a) => (
            <ShelfItem key={a.id}>
              <MediaCard kind="album" id={a.id} title={a.title} subtitle={a.artist?.name} image={a.coverSmall || a.cover} />
            </ShelfItem>
          ))}
        </Section>
      )}
      {data.playlists.length > 0 && (
        <Section title="Playlists" action={<ShowAll onClick={() => onTab("playlists")} />}>
          {data.playlists.map((p) => (
            <ShelfItem key={p.id}>
              <MediaCard kind="playlist" id={p.id} title={p.title} subtitle={p.creator ? `By ${p.creator}` : "Playlist"} image={p.coverSmall || p.cover} />
            </ShelfItem>
          ))}
        </Section>
      )}
    </div>
  );
}

const ShowAll = ({ onClick }) => (
  <button onClick={onClick} className="mr-2 text-sm font-semibold text-muted hover:text-white hover:underline">
    Show all
  </button>
);

function TopResult({ top, tracks, ctx }) {
  const item = top.item;
  const isArtist = top.kind === "artist";
  const href = isArtist ? `/artist/${item.id}` : item.album?.id ? `/album/${item.album.id}` : null;
  const playing = usePlayer((s) => s.isPlaying && (isArtist ? s.context?.type === "artist" && s.context.id === item.id : s.queue[s.index]?.id === item.id));
  const [loading, setLoading] = useState(false);
  const play = async () => {
    const st = usePlayer.getState();
    if (playing) return st.togglePlay();
    if (isArtist) {
      setLoading(true);
      try {
        const res = await fetch(`/api/music/artist/${item.id}`).then((r) => r.json());
        if (!st.playTracks(res.topTracks || [], 0, { context: { type: "artist", id: item.id, title: item.name, href } })) toast("No previews available.");
      } catch {
        toast("Couldn't load this artist.", { type: "error" });
      } finally {
        setLoading(false);
      }
    } else if (!st.playTrack(item, tracks, { context: ctx })) toast("No preview is available for this track.");
  };
  return (
    <div>
      <h2 className="mb-2 text-xl font-bold md:text-2xl">Top result</h2>
      <div className="group relative rounded-xl bg-card/70 p-5 transition hover:bg-card-hover">
        <Artwork src={isArtist ? item.pictureSmall || item.picture : item.album?.coverSmall} alt={isArtist ? item.name : item.title} kind={isArtist ? "artist" : "track"} className="h-24 w-24 shadow-xl" />
        <div className="mt-4 truncate text-3xl font-extrabold">{href ? <Link href={href} className="hover:underline">{isArtist ? item.name : item.title}</Link> : item.title}</div>
        <div className="mt-1 text-sm text-muted">
          <span className="mr-2 rounded-full bg-black/40 px-2.5 py-0.5 text-xs font-bold text-white">{isArtist ? "Artist" : "Song"}</span>
          {!isArtist && item.artist?.name}
        </div>
        <PlayButton className="absolute bottom-5 right-5 md:opacity-0 md:group-hover:opacity-100" playing={playing} loading={loading} onClick={play} />
      </div>
    </div>
  );
}

function CategoryResults({ q, type, filters }) {
  const getKey = (pageIndex, prev) => {
    if (prev && !prev.hasMore) return null;
    return `/api/music/search?${buildQuery({ q, type, ...filters, page: String(pageIndex + 1), limit: String(PAGE) })}`;
  };
  const { data, error, size, setSize, isLoading, isValidating, mutate } = useSWRInfinite(getKey, { revalidateFirstPage: false });
  const items = useMemo(() => {
    const seen = new Set();
    return (data || []).flatMap((p) => p.items).filter((x) => !seen.has(x.id) && seen.add(x.id));
  }, [data]);
  const hasMore = data?.[data.length - 1]?.hasMore;
  const loadingMore = isValidating && size > (data?.length || 0);

  if (error && !data) return <ErrorState error={error} onRetry={() => mutate()} title="Search failed" />;
  if (isLoading) return type === "tracks" ? <TrackListSkeleton count={10} /> : <CardGridSkeleton round={type === "artists"} />;
  if (!items.length)
    return (
      <EmptyState icon={{ tracks: Music2, artists: User, albums: Disc3, playlists: ListMusic }[type]} title={`No ${TABS.find((t) => t.id === type).label.toLowerCase()} found for “${q}”`}>
        {data?.[0]?.notes?.[0] || "Try different keywords or remove some filters."}
      </EmptyState>
    );

  const ctx = { type: "search", id: q, title: `Search: ${q}`, href: `/search?q=${encodeURIComponent(q)}&type=tracks` };
  return (
    <div>
      <Notes notes={data?.[0]?.notes} />
      {type === "tracks" ? (
        <TrackList tracks={items} context={ctx} />
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
          {items.map((x) =>
            type === "artists" ? (
              <MediaCard key={x.id} kind="artist" id={x.id} title={x.name} subtitle={x.provider === "itunes" ? `Artist · iTunes${x.genre ? ` · ${x.genre}` : ""}` : "Artist"} image={x.pictureSmall || x.picture} />
            ) : type === "albums" ? (
              <MediaCard key={x.id} kind="album" id={x.id} title={x.title} subtitle={[x.releaseDate?.slice(0, 4), x.artist?.name].filter(Boolean).join(" · ")} image={x.coverSmall || x.cover} />
            ) : (
              <MediaCard key={x.id} kind="playlist" id={x.id} title={x.title} subtitle={x.creator ? `By ${x.creator}` : `${x.trackCount ?? ""} songs`} image={x.coverSmall || x.cover} />
            )
          )}
        </div>
      )}
      {hasMore && (
        <div className="mt-6 flex justify-center">
          <button onClick={() => setSize(size + 1)} disabled={loadingMore} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-2 text-sm font-semibold hover:border-white disabled:opacity-60">
            {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />} Load more
          </button>
        </div>
      )}
    </div>
  );
}
