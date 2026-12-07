"use client";
import { useState } from "react";
import useSWR from "swr";
import { BadgeCheck, ExternalLink } from "lucide-react";
import CollectionActions from "@/components/music/CollectionActions";
import TrackList from "@/components/music/TrackList";
import Section, { ShelfItem } from "@/components/music/Section";
import MediaCard from "@/components/music/MediaCard";
import Attribution from "@/components/music/Attribution";
import Artwork from "@/components/ui/Artwork";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatNumber, formatYear, formatDate } from "@/lib/format";

export default function ArtistView({ artist, topTracks, albums, singles, related }) {
  const [showAll, setShowAll] = useState(false);
  const [disco, setDisco] = useState(albums.length ? "albums" : "singles");
  const { data: aboutData, isLoading: aboutLoading } = useSWR(`/api/music/artist/${artist.id}/about?name=${encodeURIComponent(artist.name)}`, { revalidateOnFocus: false });
  const about = aboutData?.about;
  const context = { type: "artist", id: artist.id, title: artist.name, href: `/artist/${artist.id}` };
  const discoItems = disco === "albums" ? albums : singles;

  return (
    <div>
      {/* Hero */}
      <div className="relative -mx-4 -mt-16 h-[300px] overflow-hidden md:-mx-6 md:h-[380px]">
        {artist.picture ? (
          <img src={artist.picture} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover object-[center_25%]" onError={(e) => (e.currentTarget.style.display = "none")} />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-accent-2/30" />
        <div className="absolute bottom-0 left-0 right-0 flex items-end gap-5 px-4 pb-6 md:px-6">
          <Artwork src={artist.pictureSmall} alt={artist.name} kind="artist" className="hidden h-28 w-28 shrink-0 shadow-2xl ring-4 ring-black/30 sm:block" />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-white/90">
              <BadgeCheck className="h-5 w-5 text-accent-soft" aria-hidden /> Artist
              {artist.provider === "itunes" && <span className="rounded bg-white/15 px-1.5 text-xs">iTunes</span>}
            </p>
            <h1 className="mt-1 truncate text-5xl font-extrabold tracking-tight md:text-7xl">{artist.name}</h1>
            {artist.fans ? <p className="mt-2 text-sm text-white/80">{formatNumber(artist.fans)} fans on Deezer</p> : null}
          </div>
        </div>
      </div>

      <CollectionActions tracks={topTracks} context={context} favoriteType="artist" favoriteItem={artist} />

      {topTracks.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-xl font-bold md:text-2xl">Popular</h2>
          <TrackList tracks={showAll ? topTracks : topTracks.slice(0, 5)} showHeader={false} context={context} />
          {topTracks.length > 5 && (
            <button onClick={() => setShowAll((v) => !v)} className="mt-2 px-3 text-sm font-bold text-muted hover:text-white">
              {showAll ? "Show less" : "See more"}
            </button>
          )}
        </section>
      )}

      {(albums.length > 0 || singles.length > 0) && (
        <Section
          title="Discography"
          action={
            <div className="mr-2 flex gap-2">
              {albums.length > 0 && (
                <button onClick={() => setDisco("albums")} aria-pressed={disco === "albums"} className={`rounded-full px-3 py-1 text-sm font-semibold ${disco === "albums" ? "bg-white text-black" : "bg-white/10"}`}>
                  Albums
                </button>
              )}
              {singles.length > 0 && (
                <button onClick={() => setDisco("singles")} aria-pressed={disco === "singles"} className={`rounded-full px-3 py-1 text-sm font-semibold ${disco === "singles" ? "bg-white text-black" : "bg-white/10"}`}>
                  Singles & EPs
                </button>
              )}
            </div>
          }
        >
          {discoItems.map((a) => (
            <ShelfItem key={a.id}>
              <MediaCard kind="album" id={a.id} title={a.title} subtitle={[formatYear(a.releaseDate), { single: "Single", ep: "EP", compile: "Compilation" }[a.type] || "Album"].filter(Boolean).join(" · ")} image={a.coverSmall || a.cover} />
            </ShelfItem>
          ))}
        </Section>
      )}

      {related.length > 0 && (
        <Section title="Fans also like">
          {related.map((a) => (
            <ShelfItem key={a.id}>
              <MediaCard kind="artist" id={a.id} title={a.name} subtitle="Artist" image={a.pictureSmall || a.picture} />
            </ShelfItem>
          ))}
        </Section>
      )}

      <section className="mb-6 max-w-3xl" aria-label="About">
        <h2 className="mb-3 text-xl font-bold md:text-2xl">About</h2>
        <div className="rounded-xl bg-card/70 p-5">
          {aboutLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : about ? (
            <>
              <p className="leading-relaxed text-white/85">
                <strong>{about.name}</strong>
                {about.disambiguation ? ` (${about.disambiguation})` : ""} is {about.type === "Group" ? "a group" : about.type === "Person" ? "an artist" : "an artist"}
                {about.beginArea || about.area ? ` from ${about.beginArea ? `${about.beginArea}, ` : ""}${about.area || ""}` : ""}
                {about.begin ? `, ${about.type === "Person" ? "born" : "active since"} ${formatDate(about.begin)}` : ""}
                {about.end ? ` (until ${formatDate(about.end)})` : ""}.
              </p>
              {about.genres.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {about.genres.map((g) => (
                    <span key={g} className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold capitalize">{g}</span>
                  ))}
                </div>
              )}
              {about.links.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                  {about.links.map((l) => (
                    <li key={l.url}>
                      <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-muted hover:text-white hover:underline">
                        {l.label} <ExternalLink className="h-3 w-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 text-xs text-subtle">
                Metadata from{" "}
                <a href={about.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">MusicBrainz</a> (CC0).
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">
              {aboutData?.unavailable ? "Artist details are temporarily unavailable." : `No biography is available for ${artist.name} yet.`}
            </p>
          )}
        </div>
      </section>
      <Attribution provider={artist.provider} link={artist.link} />
    </div>
  );
}
