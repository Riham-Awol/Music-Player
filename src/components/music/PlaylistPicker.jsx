"use client";
import { useState } from "react";
import { Plus, ListMusic, Loader2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Artwork from "@/components/ui/Artwork";
import { useUI } from "@/store/ui";
import { useLibrary } from "@/store/library";

/** "Add to playlist" dialog: pick an existing playlist or create a new one. */
export default function PlaylistPicker() {
  const picker = useUI((s) => s.playlistPicker);
  const close = useUI((s) => s.closePlaylistPicker);
  const playlists = useLibrary((s) => s.playlists);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(null);
  const tracks = picker?.tracks || [];

  const add = async (id) => {
    setBusy(id);
    await useLibrary.getState().addToPlaylist(id, tracks);
    setBusy(null);
    close();
  };
  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy("new");
    const p = await useLibrary.getState().createPlaylist({ name: name.trim(), tracks });
    setBusy(null);
    if (p) {
      setName("");
      close();
    }
  };

  return (
    <Modal open={!!picker} onClose={close} title={tracks.length > 1 ? `Add ${tracks.length} songs to playlist` : "Add to playlist"}>
      <form onSubmit={create} className="mb-4 flex gap-2">
        <label htmlFor="new-playlist" className="sr-only">New playlist name</label>
        <input
          id="new-playlist"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          placeholder="New playlist name"
          className="min-w-0 flex-1 rounded-full bg-white/10 px-4 py-2 text-sm outline-none ring-accent placeholder:text-subtle focus:ring-2"
        />
        <button type="submit" disabled={!name.trim() || busy} className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold disabled:opacity-50">
          {busy === "new" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Create
        </button>
      </form>
      {playlists.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">You don&apos;t have any playlists yet. Create one above.</p>
      ) : (
        <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
          {playlists.map((p) => (
            <li key={p.id}>
              <button
                onClick={() => add(p.id)}
                disabled={!!busy}
                className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-white/10 disabled:opacity-60"
              >
                <Artwork src={p.coverImage || p.previewCovers?.[0]} alt={p.name} kind="playlist" className="h-11 w-11" iconSize="45%" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{p.name}</div>
                  <div className="text-xs text-muted">{p.trackCount} songs</div>
                </div>
                {busy === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListMusic className="h-4 w-4 text-muted" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
