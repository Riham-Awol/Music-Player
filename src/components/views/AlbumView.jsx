"use client";
import Link from "next/link";
import useSWR from "swr";
import CollectionHeader, { Dot } from "@/components/music/CollectionHeader";
import CollectionActions from "@/components/music/CollectionActions";
import TrackList from "@/components/music/TrackList";
import Section, { ShelfItem } from "@/components/music/Section";
import MediaCard from "@/components/music/MediaCard";
import Attribution from "@/components/music/Attribution";
import { EmptyState } from "@/components/ui/States";
import { Disc3 } from "lucide-react";
import { formatTotalDuration, formatYear, formatDate, plural } from "@/lib/format";

export default function AlbumView({ album, moreByArtist }) {
  const { data: enrich } = useSWR(`/api/music/album/${album.id}?enrich=1`, { revalidateOnFocus: false });
  const mb = enrich?.metadata;
  const tracks = album.tracks || [];
  const context = { type: "album", id: album.id, title: album.title, href: `/album/${album.id}` };
  const typeLabel = { single: "Single", ep: "EP", compile: "Compilation" }[album.type] || "Album";
  const genres = album.genres?.length ? album.genres.map((g) => g.name) : mb?.genres || [];

  return (
    <div>
      <CollectionHeader image={album.cover} title={album.title} label={typeLabel}>
        {album.artist?.id ? (
          <Link href={`/artist/${album.artist.id}`} className="font-bold text-white hover:underline">
            {album.artist.name}
          </Link>
        ) : (
          <span className="font-bold text-white">{album.artist?.name}</span>
        )}
        {album.releaseDate && (
          <>
            <Dot />
            <span>{formatYear(album.releaseDate)}</span>
          </>
        )}
        <Dot />
        <span>{plural(tracks.length || album.trackCount || 0, "song")}</span>
        {album.duration ? (
          <>
            <span>,</span>
            <span className="text-white/60">{formatTotalDuration(album.duration)}</span>
          </>
        ) : null}
      </CollectionHeader>

      <CollectionActions tracks={tracks} context={context} favoriteType="album" favoriteItem={album} />

      {tracks.length ? (
        <TrackList tracks={tracks} showAlbum={false} showArt={false} numberFrom="track" context={context} />
      ) : (
        <EmptyState icon={Disc3} title="No tracks available">The provider didn&apos;t return a track listing for this release.</EmptyState>
      )}

      <dl className="mt-8 grid gap-x-8 gap-y-2 text-sm text-muted sm:grid-cols-2">
        {album.releaseDate && (
          <div>
            <dt className="inline font-semibold text-white/80">Released: </dt>
            <dd className="inline">{formatDate(album.releaseDate)}</dd>
          </div>
        )}
        {mb?.firstReleaseDate && mb.firstReleaseDate !== album.releaseDate && (
          <div>
            <dt className="inline font-semibold text-white/80">First released: </dt>
            <dd className="inline">{formatDate(mb.firstReleaseDate)}</dd>
          </div>
        )}
        {genres.length > 0 && (
          <div>
            <dt className="inline font-semibold text-white/80">Genres: </dt>
            <dd className="inline capitalize">{genres.join(", ")}</dd>
          </div>
        )}
        {album.label && (
          <div>
            <dt className="inline font-semibold text-white/80">{album.provider === "itunes" ? "Copyright: " : "Label: "}</dt>
            <dd className="inline">{album.label}</dd>
          </div>
        )}
        {mb && (
          <div className="sm:col-span-2">
            <dt className="inline font-semibold text-white/80">Metadata: </dt>
            <dd className="inline">
              <a href={mb.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
                MusicBrainz {mb.primaryType ? `(${mb.primaryType}${mb.secondaryTypes?.length ? `, ${mb.secondaryTypes.join(", ")}` : ""})` : ""}
              </a>
            </dd>
          </div>
        )}
      </dl>

      {moreByArtist?.length > 0 && (
        <div className="mt-10">
          <Section title={`More by ${album.artist?.name}`} href={album.artist?.id ? `/artist/${album.artist.id}` : undefined}>
            {moreByArtist.map((a) => (
              <ShelfItem key={a.id}>
                <MediaCard kind="album" id={a.id} title={a.title} subtitle={[formatYear(a.releaseDate), a.type === "single" ? "Single" : null].filter(Boolean).join(" · ")} image={a.coverSmall || a.cover} />
              </ShelfItem>
            ))}
          </Section>
        </div>
      )}
      <Attribution provider={album.provider} link={album.link} />
    </div>
  );
}
