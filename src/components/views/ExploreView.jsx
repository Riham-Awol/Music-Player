"use client";
import useSWR from "swr";
import Section, { ShelfItem } from "@/components/music/Section";
import MediaCard from "@/components/music/MediaCard";
import TrackList from "@/components/music/TrackList";
import GenreGrid from "@/components/music/GenreGrid";
import { CardRowSkeleton, TrackListSkeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";

export default function ExploreView() {
  const { data, error, mutate } = useSWR("/api/music/trending?limit=40");
  return (
    <div className="pt-2">
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight md:text-4xl">Explore</h1>
      <Section title="Browse genres" scroller={false}>
        <GenreGrid />
      </Section>
      {error ? (
        <ErrorState error={error} onRetry={() => mutate()} />
      ) : (
        <>
          <Section title="New releases">
            {!data ? <CardRowSkeleton /> : data.newReleases.map((a) => (
              <ShelfItem key={a.id}><MediaCard kind="album" id={a.id} title={a.title} subtitle={a.artist?.name} image={a.coverSmall || a.cover} /></ShelfItem>
            ))}
          </Section>
          <Section title="Top 40 tracks" subtitle="The global chart right now" scroller={false}>
            {!data ? <TrackListSkeleton count={10} /> : <TrackList tracks={data.tracks} context={{ type: "chart", id: "top40", title: "Top 40", href: "/explore" }} />}
          </Section>
          <Section title="Top albums">
            {!data ? <CardRowSkeleton /> : data.albums.map((a) => (
              <ShelfItem key={a.id}><MediaCard kind="album" id={a.id} title={a.title} subtitle={a.artist?.name} image={a.coverSmall || a.cover} /></ShelfItem>
            ))}
          </Section>
          <Section title="Top artists">
            {!data ? <CardRowSkeleton round /> : data.artists.map((a) => (
              <ShelfItem key={a.id}><MediaCard kind="artist" id={a.id} title={a.name} subtitle="Artist" image={a.pictureSmall || a.picture} /></ShelfItem>
            ))}
          </Section>
          <Section title="Popular playlists">
            {!data ? <CardRowSkeleton /> : data.playlists.map((p) => (
              <ShelfItem key={p.id}><MediaCard kind="playlist" id={p.id} title={p.title} subtitle={p.creator ? `By ${p.creator}` : "Playlist"} image={p.coverSmall || p.cover} /></ShelfItem>
            ))}
          </Section>
        </>
      )}
    </div>
  );
}
