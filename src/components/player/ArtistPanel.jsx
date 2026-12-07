"use client";
import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import Artwork from "@/components/ui/Artwork";
import { Skeleton } from "@/components/ui/Skeleton";
import TrackList from "@/components/music/TrackList";
import { formatNumber } from "@/lib/format";

/** Artist info + related tracks for the currently playing track. */
export default function ArtistPanel({ track }) {
  const artistId = track?.artist?.id;
  const { data, isLoading } = useSWR(artistId ? `/api/music/artist/${artistId}` : null, fetcher, { revalidateOnFocus: false });
  if (!track) return null;
  if (isLoading) return <Skeleton className="h-48 w-full" />;
  if (!data) return null;
  const { artist, topTracks, related } = data;
  const more = topTracks.filter((t) => t.id !== track.id).slice(0, 5);
  return (
    <div className="space-y-5">
      <Link href={`/artist/${artist.id}`} className="block overflow-hidden rounded-xl bg-card transition hover:bg-card-hover">
        <Artwork src={artist.picture} alt={artist.name} kind="artist" rounded="rounded-none" className="aspect-[16/10] w-full" />
        <div className="p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">About the artist</div>
          <div className="mt-1 text-lg font-bold">{artist.name}</div>
          {artist.fans ? <div className="text-sm text-muted">{formatNumber(artist.fans)} fans on Deezer</div> : null}
        </div>
      </Link>
      {more.length > 0 && (
        <div>
          <h3 className="mb-2 px-1 text-sm font-bold text-muted">More from {artist.name}</h3>
          <TrackList tracks={more} showAlbum={false} showNumbers={false} showHeader={false} compact context={{ type: "artist", id: artist.id, title: artist.name, href: `/artist/${artist.id}` }} />
        </div>
      )}
      {related?.length > 0 && (
        <div>
          <h3 className="mb-2 px-1 text-sm font-bold text-muted">Related artists</h3>
          <div className="flex flex-wrap gap-2">
            {related.slice(0, 8).map((a) => (
              <Link key={a.id} href={`/artist/${a.id}`} className="flex items-center gap-2 rounded-full bg-white/[0.06] py-1 pl-1 pr-3 text-sm hover:bg-white/[0.12]">
                <Artwork src={a.pictureSmall} alt={a.name} kind="artist" className="h-7 w-7" />
                {a.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
