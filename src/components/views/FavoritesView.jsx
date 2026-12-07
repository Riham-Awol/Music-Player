"use client";
import { useRouter, useSearchParams } from "next/navigation";
import useSWRInfinite from "swr/infinite";
import { Heart, Loader2 } from "lucide-react";
import RequireAuth from "@/components/layout/RequireAuth";
import TrackList from "@/components/music/TrackList";
import MediaCard from "@/components/music/MediaCard";
import CollectionActions from "@/components/music/CollectionActions";
import { TrackListSkeleton, CardGridSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { timeAgo } from "@/lib/format";

const TABS = [
  { id: "tracks", label: "Songs" },
  { id: "albums", label: "Albums" },
  { id: "artists", label: "Artists" },
];

function List({ type }) {
  const { data, error, size, setSize, isLoading, isValidating, mutate } = useSWRInfinite(
    (i, prev) => (prev && !prev.hasMore ? null : `/api/favorites?type=${type}&page=${i + 1}&limit=50`),
    { revalidateFirstPage: true }
  );
  const items = (data || []).flatMap((p) => p.items);
  const total = data?.[0]?.total ?? 0;
  const hasMore = data?.[data.length - 1]?.hasMore;

  if (error) return <ErrorState error={error} onRetry={() => mutate()} />;
  if (isLoading) return type === "tracks" ? <TrackListSkeleton /> : <CardGridSkeleton round={type === "artists"} />;
  if (!items.length)
    return (
      <EmptyState icon={Heart} title={type === "tracks" ? "Songs you like will appear here" : type === "albums" ? "Save albums with the heart button" : "Follow artists to see them here"}>
        {type === "tracks" ? "Tap the heart on any song to save it." : type === "albums" ? "Open an album and tap the heart to save it." : "Open an artist page and tap Follow."}
      </EmptyState>
    );

  const context = { type: "favorites", id: "favorites", title: "Favorite songs", href: "/favorites" };
  return (
    <>
      {type === "tracks" ? (
        <>
          <CollectionActions tracks={items} context={context} />
          <TrackList tracks={items} context={context} extraColumn={{ label: "Date added", render: (t) => timeAgo(t.favoritedAt) }} />
        </>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
          {items.map((x) =>
            type === "albums" ? (
              <MediaCard key={x.id} kind="album" id={x.id} title={x.title} subtitle={x.artist?.name} image={x.cover} />
            ) : (
              <MediaCard key={x.id} kind="artist" id={x.id} title={x.name} subtitle="Artist" image={x.picture} />
            )
          )}
        </div>
      )}
      <p className="mt-4 text-sm text-subtle">{total} saved</p>
      {hasMore && (
        <div className="mt-4 flex justify-center">
          <button onClick={() => setSize(size + 1)} disabled={isValidating} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-2 text-sm font-semibold hover:border-white">
            {isValidating && <Loader2 className="h-4 w-4 animate-spin" />} Load more
          </button>
        </div>
      )}
    </>
  );
}

export default function FavoritesView() {
  const sp = useSearchParams();
  const router = useRouter();
  const type = TABS.some((t) => t.id === sp.get("tab")) ? sp.get("tab") : "tracks";
  return (
    <div className="pt-2">
      <RequireAuth title="Sign in to see your favorites">
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-gradient-to-br from-accent-2 to-accent shadow-lg md:h-20 md:w-20">
            <Heart className="h-8 w-8 fill-white md:h-10 md:w-10" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight md:text-5xl">Favorites</h1>
        </div>
        <div role="tablist" className="mb-4 flex gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={type === t.id}
              onClick={() => router.replace(`/favorites${t.id === "tracks" ? "" : `?tab=${t.id}`}`, { scroll: false })}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${type === t.id ? "bg-white text-black" : "bg-white/[0.08] hover:bg-white/[0.15]"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <List key={type} type={type} />
      </RequireAuth>
    </div>
  );
}
