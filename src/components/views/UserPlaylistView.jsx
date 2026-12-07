"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR, { mutate as globalMutate } from "swr";
import { Reorder, useDragControls } from "framer-motion";
import { Pencil, Trash2, GripVertical, ChevronUp, ChevronDown, ImagePlus, Search, Plus, Check, Loader2, ListMusic, Play, Pause } from "lucide-react";
import RequireAuth from "@/components/layout/RequireAuth";
import CollectionHeader, { Dot } from "@/components/music/CollectionHeader";
import CollectionActions from "@/components/music/CollectionActions";
import TrackMenu from "@/components/music/TrackMenu";
import Artwork from "@/components/ui/Artwork";
import HeartButton from "@/components/ui/HeartButton";
import Modal from "@/components/ui/Modal";
import { Button, IconButton, Equalizer } from "@/components/ui/Buttons";
import { HeroSkeleton, TrackListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/fetcher";
import { resizeImage } from "@/lib/image-resize";
import { formatDuration, formatTotalDuration, plural, timeAgo } from "@/lib/format";
import { usePlayer } from "@/store/player";
import { useLibrary } from "@/store/library";
import { toast } from "@/store/ui";

export default function UserPlaylistView({ id }) {
  return (
    <RequireAuth title="Sign in to see this playlist">
      <Inner id={id} />
    </RequireAuth>
  );
}

function Inner({ id }) {
  const router = useRouter();
  const key = `/api/playlists/${id}`;
  const { data, error, isLoading, mutate } = useSWR(key);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [order, setOrder] = useState(null); // { base, list }: local order while saving
  const saveTimer = useRef(null);

  const playlist = data?.playlist;

  if (error) {
    if (error.status === 404) return <EmptyState icon={ListMusic} title="Playlist not found">It may have been deleted.</EmptyState>;
    return <ErrorState error={error} onRetry={() => mutate()} />;
  }
  if (isLoading || !playlist)
    return (
      <>
        <HeroSkeleton />
        <TrackListSkeleton />
      </>
    );

  // A local order only applies to the server list it was derived from.
  const tracks = order && order.base === playlist.tracks ? order.list : playlist.tracks;
  const context = { type: "user-playlist", id: playlist.id, title: playlist.name, href: `/playlists/${playlist.id}` };
  const refresh = () => {
    mutate();
    useLibrary.getState().refreshPlaylists();
    globalMutate((k) => typeof k === "string" && k.startsWith("/api/playlists?"));
  };

  const persistOrder = (next) => {
    setOrder({ base: playlist.tracks, list: next });
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await api(`${key}/tracks`, { method: "PUT", body: { order: next.map((t) => t.id) } });
        mutate({ playlist: { ...playlist, tracks: next } }, false);
      } catch (e) {
        toast(e.message, { type: "error" });
        setOrder(null);
        mutate();
      }
    }, 500);
  };

  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= tracks.length) return;
    const next = [...tracks];
    [next[i], next[j]] = [next[j], next[i]];
    persistOrder(next);
  };

  const remove = async (t) => {
    const prev = playlist;
    mutate({ playlist: { ...playlist, tracks: playlist.tracks.filter((x) => x.id !== t.id), trackCount: playlist.trackCount - 1 } }, false);
    try {
      await api(`${key}/tracks?trackId=${encodeURIComponent(t.id)}`, { method: "DELETE" });
      toast(`Removed from “${playlist.name}”`);
      refresh();
    } catch (e) {
      mutate({ playlist: prev }, false);
      toast(e.message, { type: "error" });
    }
  };

  const del = async () => {
    try {
      await api(key, { method: "DELETE" });
      toast(`Deleted “${playlist.name}”`);
      useLibrary.getState().refreshPlaylists();
      globalMutate((k) => typeof k === "string" && k.startsWith("/api/playlists"));
      router.push("/playlists");
    } catch (e) {
      toast(e.message, { type: "error" });
    }
  };

  return (
    <div>
      <CollectionHeader image={playlist.coverImage || playlist.previewCovers?.[0]} title={playlist.name} label="Playlist" kind="playlist">
        {playlist.description && <p className="mb-1 w-full text-white/70">{playlist.description}</p>}
        <span>{plural(playlist.tracks.length, "song")}</span>
        {playlist.duration > 0 && (
          <>
            <Dot />
            <span className="text-white/60">{formatTotalDuration(playlist.duration)}</span>
          </>
        )}
      </CollectionHeader>

      <CollectionActions tracks={tracks} context={context}>
        <IconButton label="Edit details" onClick={() => setEditing(true)}>
          <Pencil className="h-5 w-5" />
        </IconButton>
        <IconButton label="Delete playlist" onClick={() => setConfirmDelete(true)}>
          <Trash2 className="h-5 w-5" />
        </IconButton>
      </CollectionActions>

      {tracks.length === 0 ? (
        <EmptyState icon={ListMusic} title="This playlist is empty">Search below to add songs, or use “Add to playlist” from any track menu.</EmptyState>
      ) : (
        <Reorder.Group axis="y" values={tracks} onReorder={persistOrder} as="ol" aria-label="Playlist tracks" className="space-y-0.5">
          {tracks.map((t, i) => (
            <EditableRow key={t.id} track={t} index={i} count={tracks.length} tracks={tracks} context={context} onMove={move} onRemove={remove} />
          ))}
        </Reorder.Group>
      )}

      <AddSongs playlist={playlist} onAdded={refresh} />

      <EditDialog key={editing ? "open" : "closed"} open={editing} onClose={() => setEditing(false)} playlist={playlist} onSaved={refresh} />
      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete playlist?" size="sm">
        <p className="text-muted">
          This will permanently delete <strong className="text-white">{playlist.name}</strong>. This can&apos;t be undone.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button variant="danger" onClick={del}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}

function EditableRow({ track: t, index, count, tracks, context, onMove, onRemove }) {
  const controls = useDragControls();
  const active = usePlayer((s) => s.queue[s.index]?.id === t.id && s.context?.id === context.id);
  const playing = usePlayer((s) => s.isPlaying) && active;
  const canPlay = usePlayer((s) => s.canPlay(t));
  const play = () => {
    const st = usePlayer.getState();
    if (active) return st.togglePlay();
    if (!canPlay) return toast("No preview is available for this track.");
    st.playTrack(t, tracks, { context });
  };
  return (
    <Reorder.Item value={t} dragListener={false} dragControls={controls} as="li" className={`group flex items-center gap-3 rounded-md bg-bg px-2 py-2 hover:bg-white/[0.07] ${canPlay ? "" : "opacity-55"}`}>
      <button type="button" onPointerDown={(e) => controls.start(e)} aria-label="Drag to reorder" className="cursor-grab touch-none p-1 text-subtle hover:text-white active:cursor-grabbing">
        <GripVertical className="h-4 w-4" />
      </button>
      <span className="hidden w-6 text-right text-sm tabular-nums text-muted sm:block">{playing ? <Equalizer /> : index + 1}</span>
      <button type="button" onClick={play} className="relative shrink-0" aria-label={playing ? `Pause ${t.title}` : `Play ${t.title}`}>
        <Artwork src={t.album?.coverSmall} alt={t.title} kind="track" className="h-10 w-10" rounded="rounded" />
        <span className="absolute inset-0 hidden items-center justify-center rounded bg-black/50 group-hover:flex">
          {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <div className={`truncate font-medium ${active ? "text-accent" : ""}`}>{t.title}</div>
        <div className="truncate text-sm text-muted">
          {!canPlay && <span className="mr-2 rounded bg-white/10 px-1.5 py-px text-[10px] font-semibold uppercase">No preview</span>}
          {t.artist?.id ? <Link href={`/artist/${t.artist.id}`} className="hover:text-white hover:underline">{t.artist.name}</Link> : t.artist?.name}
        </div>
      </div>
      <div className="hidden min-w-0 flex-1 truncate text-sm text-muted lg:block">{t.album?.id ? <Link href={`/album/${t.album.id}`} className="hover:text-white hover:underline">{t.album.title}</Link> : t.album?.title}</div>
      <span className="hidden text-xs text-subtle xl:block">{t.addedAt ? timeAgo(t.addedAt) : ""}</span>
      <div className="flex items-center">
        <button type="button" onClick={() => onMove(index, -1)} disabled={index === 0} aria-label={`Move ${t.title} up`} className="hidden rounded p-1 text-muted hover:text-white disabled:opacity-30 group-hover:block group-focus-within:block">
          <ChevronUp className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => onMove(index, 1)} disabled={index === count - 1} aria-label={`Move ${t.title} down`} className="hidden rounded p-1 text-muted hover:text-white disabled:opacity-30 group-hover:block group-focus-within:block">
          <ChevronDown className="h-4 w-4" />
        </button>
        <HeartButton item={t} size="h-4 w-4" />
        <span className="hidden w-12 text-right text-sm tabular-nums text-muted sm:inline">{formatDuration(t.duration)}</span>
        <TrackMenu track={t} onRemove={() => onRemove(t)} />
      </div>
    </Reorder.Item>
  );
}

function EditDialog({ open, onClose, playlist, onSaved }) {
  const [name, setName] = useState(playlist.name);
  const [description, setDescription] = useState(playlist.description || "");
  const [cover, setCover] = useState(playlist.coverImage);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const fileRef = useRef(null);

  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      setCover(await resizeImage(f, 500));
    } catch (er) {
      setErr(er.message);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await api(`/api/playlists/${playlist.id}`, { method: "PUT", body: { name: name.trim(), description: description.trim() || null, coverImage: cover || null } });
      toast("Playlist updated", { type: "success" });
      onSaved();
      onClose();
    } catch (er) {
      setErr(er.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit details" size="lg">
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-[180px_1fr]">
        <div>
          <button type="button" onClick={() => fileRef.current?.click()} className="group relative block" aria-label="Choose cover image">
            <Artwork src={cover || playlist.previewCovers?.[0]} alt={name} kind="playlist" className="h-[180px] w-[180px] shadow-xl" />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-md bg-black/60 text-sm font-semibold opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
              <ImagePlus className="h-8 w-8" /> Choose photo
            </span>
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
          {cover && (
            <button type="button" onClick={() => setCover(null)} className="mt-2 text-xs font-semibold text-muted hover:text-white">
              Remove photo
            </button>
          )}
        </div>
        <div className="space-y-3">
          <label className="block text-sm font-semibold">
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} className="mt-1 w-full rounded-md bg-white/10 px-3 py-2.5 font-normal outline-none ring-accent focus:ring-2" />
          </label>
          <label className="block text-sm font-semibold">
            Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} rows={4} placeholder="Add an optional description" className="mt-1 w-full resize-none rounded-md bg-white/10 px-3 py-2.5 font-normal outline-none ring-accent focus:ring-2" />
          </label>
          {err && <p className="text-sm text-red-400" role="alert">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy || !name.trim()}>{busy ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function AddSongs({ playlist, onAdded }) {
  const [q, setQ] = useState("");
  const dq = useDebounce(q.trim(), 400);
  const { data, isLoading } = useSWR(dq.length >= 2 ? `/api/music/search?q=${encodeURIComponent(dq)}&type=tracks&limit=8` : null);
  const [adding, setAdding] = useState(null);
  const inPlaylist = new Set(playlist.tracks.map((t) => t.id));

  const add = async (t) => {
    setAdding(t.id);
    await useLibrary.getState().addToPlaylist(playlist.id, t);
    setAdding(null);
    onAdded();
  };

  return (
    <section className="mt-10 border-t border-white/10 pt-6" aria-label="Add songs">
      <h2 className="text-lg font-bold">Let&apos;s find something for your playlist</h2>
      <label className="mt-3 flex max-w-md items-center gap-2 rounded-md bg-white/[0.08] px-3 py-2 focus-within:ring-2 focus-within:ring-accent">
        <Search className="h-4 w-4 text-muted" />
        <span className="sr-only">Search for songs to add</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for songs" className="w-full bg-transparent text-sm outline-none placeholder:text-subtle" />
        {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
      </label>
      {data?.items?.length > 0 && (
        <ul className="mt-3 space-y-0.5">
          {data.items.map((t) => (
            <li key={t.id} className="flex items-center gap-3 rounded-md p-2 hover:bg-white/[0.07]">
              <Artwork src={t.album?.coverSmall} alt={t.title} kind="track" className="h-10 w-10" rounded="rounded" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{t.title}</div>
                <div className="truncate text-sm text-muted">{t.artist?.name}{!t.previewUrl ? " · No preview" : ""}</div>
              </div>
              <span className="hidden truncate text-sm text-muted md:block md:w-1/4">{t.album?.title}</span>
              {inPlaylist.has(t.id) ? (
                <span className="inline-flex items-center gap-1 px-3 text-sm text-accent"><Check className="h-4 w-4" /> Added</span>
              ) : (
                <button onClick={() => add(t)} disabled={adding === t.id} className="inline-flex items-center gap-1 rounded-full border border-white/30 px-4 py-1.5 text-sm font-semibold hover:border-white disabled:opacity-50">
                  {adding === t.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {data && !data.items.length && <p className="mt-3 text-sm text-muted">No songs found for “{dq}”.</p>}
    </section>
  );
}
