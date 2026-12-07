"use client";
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Heart, History, Plus, ListMusic } from "lucide-react";
import RequireAuth from "@/components/layout/RequireAuth";
import Section, { ShelfItem } from "@/components/music/Section";
import MediaCard from "@/components/music/MediaCard";
import { CreatePlaylistDialog } from "@/components/views/PlaylistsView";
import { CardRowSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/States";
import { Button } from "@/components/ui/Buttons";

function Inner() {
  const [open, setOpen] = useState(false);
  const me = useSWR("/api/me");
  const playlists = useSWR("/api/playlists?limit=100");
  const albums = useSWR("/api/favorites?type=albums&limit=20");
  const artists = useSWR("/api/favorites?type=artists&limit=20");
  const stats = me.data?.user?.stats;

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">My Library</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> New playlist
        </Button>
      </div>
      <div className="mb-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/favorites" className="flex items-center gap-4 rounded-xl bg-gradient-to-br from-accent-2 to-accent p-5 transition hover:brightness-110">
          <Heart className="h-10 w-10 fill-white" />
          <div>
            <div className="text-xl font-bold">Favorites</div>
            <div className="text-sm text-white/80">{stats ? `${stats.favoriteTracks} songs · ${stats.favoriteAlbums} albums · ${stats.favoriteArtists} artists` : "…"}</div>
          </div>
        </Link>
        <Link href="/recent" className="flex items-center gap-4 rounded-xl bg-card p-5 transition hover:bg-card-hover">
          <History className="h-10 w-10 text-accent" />
          <div>
            <div className="text-xl font-bold">Recently played</div>
            <div className="text-sm text-muted">{stats ? `${stats.recentlyPlayed} plays in history` : "…"}</div>
          </div>
        </Link>
        <Link href="/playlists" className="flex items-center gap-4 rounded-xl bg-card p-5 transition hover:bg-card-hover">
          <ListMusic className="h-10 w-10 text-accent" />
          <div>
            <div className="text-xl font-bold">Playlists</div>
            <div className="text-sm text-muted">{stats ? `${stats.playlists} playlists` : "…"}</div>
          </div>
        </Link>
      </div>

      <Section title="Your playlists" href="/playlists">
        {!playlists.data ? (
          <CardRowSkeleton />
        ) : playlists.data.items.length === 0 ? (
          <div className="w-full px-2"><EmptyState icon={ListMusic} title="No playlists yet" action={<Button onClick={() => setOpen(true)}>Create playlist</Button>} /></div>
        ) : (
          playlists.data.items.map((p) => (
            <ShelfItem key={p.id}>
              <MediaCard kind="user-playlist" id={p.id} title={p.name} subtitle={`${p.trackCount} songs`} image={p.coverImage || p.previewCovers?.[0]} />
            </ShelfItem>
          ))
        )}
      </Section>
      {artists.data?.items?.length > 0 && (
        <Section title="Artists you follow" href="/favorites?tab=artists">
          {artists.data.items.map((a) => (
            <ShelfItem key={a.id}><MediaCard kind="artist" id={a.id} title={a.name} subtitle="Artist" image={a.picture} /></ShelfItem>
          ))}
        </Section>
      )}
      {albums.data?.items?.length > 0 && (
        <Section title="Saved albums" href="/favorites?tab=albums">
          {albums.data.items.map((a) => (
            <ShelfItem key={a.id}><MediaCard kind="album" id={a.id} title={a.title} subtitle={a.artist?.name} image={a.cover} /></ShelfItem>
          ))}
        </Section>
      )}
      <CreatePlaylistDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export default function LibraryView() {
  return (
    <div className="pt-2">
      <RequireAuth>
        <Inner />
      </RequireAuth>
    </div>
  );
}
