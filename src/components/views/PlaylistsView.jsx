"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Plus, ListMusic } from "lucide-react";
import RequireAuth from "@/components/layout/RequireAuth";
import MediaCard from "@/components/music/MediaCard";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Buttons";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useLibrary } from "@/store/library";

export function CreatePlaylistDialog({ open, onClose }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    const p = await useLibrary.getState().createPlaylist({ name: name.trim(), description: description.trim() });
    setBusy(false);
    if (p) {
      onClose();
      setName("");
      setDescription("");
      router.push(`/playlists/${p.id}`);
    }
  };
  return (
    <Modal open={open} onClose={onClose} title="Create playlist">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} placeholder="My new playlist" className="mt-1 w-full rounded-md bg-white/10 px-3 py-2.5 font-normal outline-none ring-accent focus:ring-2" />
        </label>
        <label className="block text-sm font-semibold">
          Description <span className="font-normal text-muted">(optional)</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} rows={3} className="mt-1 w-full resize-none rounded-md bg-white/10 px-3 py-2.5 font-normal outline-none ring-accent focus:ring-2" />
        </label>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy || !name.trim()}>{busy ? "Creating…" : "Create"}</Button>
        </div>
      </form>
    </Modal>
  );
}

function List() {
  const [open, setOpen] = useState(false);
  const { data, error, isLoading, mutate } = useSWR("/api/playlists?limit=100");
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Playlists</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> New playlist
        </Button>
      </div>
      {error ? (
        <ErrorState error={error} onRetry={() => mutate()} />
      ) : isLoading ? (
        <CardGridSkeleton count={10} />
      ) : !data.items.length ? (
        <EmptyState icon={ListMusic} title="Create your first playlist" action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New playlist</Button>}>
          Collect your favorite previews in one place. Add songs from any track&apos;s ••• menu.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
          {data.items.map((p) => (
            <MediaCard key={p.id} kind="user-playlist" id={p.id} title={p.name} subtitle={`${p.trackCount} songs`} image={p.coverImage || p.previewCovers?.[0]} />
          ))}
        </div>
      )}
      <CreatePlaylistDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export default function PlaylistsView() {
  return (
    <div className="pt-2">
      <RequireAuth title="Sign in to see your playlists">
        <List />
      </RequireAuth>
    </div>
  );
}
