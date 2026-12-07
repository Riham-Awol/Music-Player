"use client";
import { useMemo } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import Section, { ShelfItem } from "@/components/music/Section";
import MediaCard from "@/components/music/MediaCard";
import TrackList from "@/components/music/TrackList";
import QuickPick from "@/components/music/QuickPick";
import { CardRowSkeleton, TrackListSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import { greeting } from "@/lib/format";
import { useRecent, uniqueTracks } from "@/hooks/useRecent";

export default function HomeView() {
  const { data: session, status } = useSession();
  const trending = useSWR("/api/music/trending?limit=20");
  const genres = useSWR("/api/music/genres");
  const recent = useRecent(30);
  const recentTracks = useMemo(() => uniqueTracks(recent.items), [recent.items]);

  // Recommendations: account signals when signed in; local history for guests.
  const recKey = useMemo(() => {
    if (status === "loading" || recent.isLoading) return null;
    if (status === "authenticated") return "/api/music/recommendations";
    const artists = [];
    const seen = new Set();
    for (const t of recentTracks) {
      if (t.artist?.name && !seen.has(t.artist.name)) {
        seen.add(t.artist.name);
        artists.push(`${t.artist.id || ""}~${t.artist.name}`);
      }
      if (artists.length >= 8) break;
    }
    return `/api/music/recommendations${artists.length ? `?artists=${encodeURIComponent(artists.join(","))}` : ""}`;
  }, [status, recent.isLoading, recentTracks]);
  const recs = useSWR(recKey, { revalidateOnFocus: false });

  // Without any listening signals the engine only returns the global chart,
  // which the "Trending now" section already shows.
  const recSections = recs.data ? recs.data.sections.filter((s) => recs.data.seeds.length > 0 || s.id !== "trending") : [];
  const name = session?.user?.name?.split(" ")[0];
  const t = trending.data;

  return (
    <div className="relative">
      <div className="pointer-events-none absolute -left-6 -right-6 -top-20 h-80 bg-gradient-to-b from-accent-2/35 via-accent/10 to-transparent md:-left-6" aria-hidden />
      <div className="relative">
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">
          {greeting()}
          {name ? `, ${name}` : ""}
        </motion.h1>

        {recentTracks.length > 0 && (
          <div className="mb-10 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-3">
            {recentTracks.slice(0, 6).map((tr) => (
              <QuickPick key={tr.id} track={tr} tracks={recentTracks} />
            ))}
          </div>
        )}

        {/* Made for you */}
        {recs.isLoading || (!recs.data && !recs.error) ? (
          <section className="mb-10">
            <Skeleton className="mb-4 h-7 w-56" />
            <TrackListSkeleton count={4} />
          </section>
        ) : recSections.length ? (
          recSections.slice(0, 3).map((s, i) =>
            s.kind === "tracks" ? (
              <Section
                key={s.id}
                title={i === 0 ? "Made for you" : s.title}
                subtitle={i === 0 ? s.title : s.reason}
                scroller={false}
                action={i === 0 ? <Sparkles className="mr-2 h-5 w-5 text-accent" aria-hidden /> : null}
              >
                <TrackList tracks={s.items.slice(0, 5)} showHeader={false} context={{ type: "recommendations", id: s.id, title: s.title, href: "/" }} />
              </Section>
            ) : (
              <Section key={s.id} title={s.title} subtitle={s.reason}>
                {s.items.map((a) => (
                  <ShelfItem key={a.id}>
                    <MediaCard kind="artist" id={a.id} title={a.name} subtitle="Artist" image={a.pictureSmall || a.picture} />
                  </ShelfItem>
                ))}
              </Section>
            )
          )
        ) : null}

        {/* Trending */}
        {trending.error ? (
          <ErrorState error={trending.error} onRetry={() => trending.mutate()} title="Couldn't load trending music" />
        ) : (
          <>
            <Section title="Trending now" subtitle={t?.source === "itunes" ? "From iTunes (Deezer is unavailable)" : "Top tracks on Deezer today"} href="/explore" scroller={false}>
              {t ? (
                <TrackList tracks={t.tracks.slice(0, 10)} context={{ type: "chart", id: "global", title: "Trending now", href: "/explore" }} />
              ) : (
                <TrackListSkeleton count={6} />
              )}
            </Section>

            <Shelf title="Featured albums" loading={!t} items={t?.albums} render={(a) => <MediaCard kind="album" id={a.id} title={a.title} subtitle={a.artist?.name} image={a.coverSmall || a.cover} />} />
            <Shelf title="Popular artists" round loading={!t} items={t?.artists} render={(a) => <MediaCard kind="artist" id={a.id} title={a.name} subtitle="Artist" image={a.pictureSmall || a.picture} />} />
            <Shelf title="Popular playlists" loading={!t} items={t?.playlists} render={(p) => <MediaCard kind="playlist" id={p.id} title={p.title} subtitle={p.creator ? `By ${p.creator}` : `${p.trackCount} songs`} image={p.coverSmall || p.cover} />} />
            <Shelf title="New releases" loading={!t} items={t?.newReleases} render={(a) => <MediaCard kind="album" id={a.id} title={a.title} subtitle={a.artist?.name} image={a.coverSmall || a.cover} />} />
          </>
        )}

        {/* Genres */}
        {genres.data?.genres?.length > 0 && (
          <Section title="Music by genre" href="/explore" scroller={false}>
            <div className="flex flex-wrap gap-2">
              {genres.data.genres.map((g) => (
                <Link key={g.id} href={`/explore/genre/${g.id}`} className="rounded-full bg-white/[0.07] px-4 py-2 text-sm font-semibold transition hover:bg-accent hover:text-white">
                  {g.name}
                </Link>
              ))}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}

function Shelf({ title, items, loading, render, round }) {
  if (loading)
    return (
      <section className="mb-10">
        <Skeleton className="mb-4 h-7 w-48" />
        <CardRowSkeleton round={round} />
      </section>
    );
  if (!items?.length) return null;
  return (
    <Section title={title}>
      {items.map((x) => (
        <ShelfItem key={x.id}>{render(x)}</ShelfItem>
      ))}
    </Section>
  );
}
