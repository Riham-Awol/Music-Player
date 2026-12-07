"use client";
import Section, { ShelfItem } from "@/components/music/Section";
import MediaCard from "@/components/music/MediaCard";
import TrackList from "@/components/music/TrackList";
import CollectionActions from "@/components/music/CollectionActions";
import Attribution from "@/components/music/Attribution";

export default function GenreView({ genre, tracks, albums, playlists, newReleases }) {
  const context = { type: "genre", id: String(genre.id), title: genre.name, href: `/explore/genre/${genre.id}` };
  return (
    <div>
      <div className="relative -mx-4 -mt-16 overflow-hidden px-4 pb-4 pt-24 md:-mx-6 md:px-6">
        <div className="absolute inset-0 bg-gradient-to-br from-accent-2/70 via-accent/25 to-transparent" aria-hidden />
        {genre.picture && <img src={genre.picture} alt="" aria-hidden onError={(e) => (e.currentTarget.style.display = "none")} className="absolute -right-10 top-6 h-60 w-60 rotate-12 rounded-xl opacity-40 shadow-2xl" />}
        <p className="relative text-xs font-bold uppercase tracking-wider text-white/80">Genre</p>
        <h1 className="relative mt-1 text-5xl font-extrabold tracking-tight md:text-7xl">{genre.name}</h1>
      </div>
      <CollectionActions tracks={tracks} context={context} />
      {tracks.length > 0 && (
        <Section title={`Top ${genre.name} tracks`} scroller={false}>
          <TrackList tracks={tracks.slice(0, 15)} context={context} />
        </Section>
      )}
      {newReleases.length > 0 && (
        <Section title="New releases">
          {newReleases.map((a) => (
            <ShelfItem key={a.id}><MediaCard kind="album" id={a.id} title={a.title} subtitle={a.artist?.name} image={a.coverSmall || a.cover} /></ShelfItem>
          ))}
        </Section>
      )}
      {genre.artists.length > 0 && (
        <Section title={`Popular ${genre.name} artists`}>
          {genre.artists.map((a) => (
            <ShelfItem key={a.id}><MediaCard kind="artist" id={a.id} title={a.name} subtitle="Artist" image={a.pictureSmall || a.picture} /></ShelfItem>
          ))}
        </Section>
      )}
      {albums.length > 0 && (
        <Section title="Top albums">
          {albums.map((a) => (
            <ShelfItem key={a.id}><MediaCard kind="album" id={a.id} title={a.title} subtitle={a.artist?.name} image={a.coverSmall || a.cover} /></ShelfItem>
          ))}
        </Section>
      )}
      {playlists.length > 0 && (
        <Section title="Playlists">
          {playlists.map((p) => (
            <ShelfItem key={p.id}><MediaCard kind="playlist" id={p.id} title={p.title} subtitle={p.creator ? `By ${p.creator}` : "Playlist"} image={p.coverSmall || p.cover} /></ShelfItem>
          ))}
        </Section>
      )}
      <Attribution provider="deezer" />
    </div>
  );
}
