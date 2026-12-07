"use client";
import Link from "next/link";
import { Clock3, Play, Pause, Ban } from "lucide-react";
import Artwork from "@/components/ui/Artwork";
import HeartButton from "@/components/ui/HeartButton";
import { Equalizer } from "@/components/ui/Buttons";
import TrackMenu from "@/components/music/TrackMenu";
import { usePlayer } from "@/store/player";
import { formatDuration, timeAgo } from "@/lib/format";
import { toast } from "@/store/ui";

/**
 * Track table used across the app. Clicking a row plays it within the list
 * (`tracks` becomes the queue). Tracks without a valid preview are shown as
 * unavailable and can't be played.
 */
export default function TrackList({
  tracks,
  showArt = true,
  showAlbum = true,
  showNumbers = true,
  showHeader = true,
  numberFrom = "index", // "index" | "track"
  context,
  onRemove,
  extraColumn, // { label, render(track) }
  compact = false,
}) {
  const currentId = usePlayer((s) => s.queue[s.index]?.id);
  const isPlaying = usePlayer((s) => s.isPlaying);
  usePlayer((s) => s.unavailable); // re-render when a track is marked unavailable

  if (!tracks?.length) return null;

  const grid = showAlbum ? "md:grid-cols-[2rem_minmax(0,4fr)_minmax(0,3fr)_auto]" : "md:grid-cols-[2rem_minmax(0,1fr)_auto]";

  return (
    <div role="table" aria-label="Tracks" className="w-full">
      {showHeader && (
        <div role="row" className={`hidden border-b border-white/10 px-3 pb-2 text-xs uppercase tracking-wider text-muted md:grid md:gap-4 ${grid}`}>
          <span role="columnheader" className="text-center">#</span>
          <span role="columnheader">Title</span>
          {showAlbum && <span role="columnheader">{extraColumn?.label || "Album"}</span>}
          <span role="columnheader" className="flex justify-end pr-12">
            <Clock3 className="h-4 w-4" aria-label="Duration" />
          </span>
        </div>
      )}
      <div role="rowgroup" className={showHeader ? "mt-2" : ""}>
        {tracks.map((t, i) => (
          <TrackRow
            key={`${t.id}-${i}`}
            track={t}
            index={i}
            number={numberFrom === "track" ? t.trackNumber || i + 1 : i + 1}
            tracks={tracks}
            active={currentId === t.id}
            playing={currentId === t.id && isPlaying}
            showArt={showArt}
            showAlbum={showAlbum}
            showNumbers={showNumbers}
            grid={grid}
            context={context}
            onRemove={onRemove}
            extraColumn={extraColumn}
            compact={compact}
          />
        ))}
      </div>
    </div>
  );
}

function TrackRow({ track: t, number, tracks, active, playing, showArt, showAlbum, showNumbers, grid, context, onRemove, extraColumn, compact }) {
  const canPlay = usePlayer.getState().canPlay(t);

  const play = () => {
    const st = usePlayer.getState();
    if (!canPlay) {
      toast("No preview is available for this track.");
      return;
    }
    if (active) return st.togglePlay();
    st.playTrack(t, tracks, { context });
  };

  return (
    <div
      role="row"
      tabIndex={0}
      onDoubleClick={play}
      onKeyDown={(e) => {
        if (e.key === "Enter" && e.target === e.currentTarget) play();
      }}
      className={`group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md px-3 ${compact ? "py-1.5" : "py-2"} outline-none transition hover:bg-white/[0.07] focus-visible:bg-white/[0.07] md:gap-4 ${grid} ${!canPlay ? "opacity-55" : ""}`}
    >
      <div role="cell" className="relative hidden h-8 w-8 items-center justify-center text-sm text-muted md:flex">
        {showNumbers && (
          <span className={`tabular-nums group-hover:hidden ${active ? "text-accent" : ""}`}>
            {playing ? <Equalizer /> : number}
          </span>
        )}
        <button
          type="button"
          onClick={play}
          aria-label={!canPlay ? `${t.title} — no preview available` : playing ? `Pause ${t.title}` : `Play ${t.title}`}
          className={`${showNumbers ? "hidden group-hover:flex" : "flex"} items-center justify-center text-white`}
        >
          {!canPlay ? <Ban className="h-4 w-4 text-muted" /> : playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
        </button>
      </div>

      <div role="cell" className="flex min-w-0 items-center gap-3">
        {showArt && (
          <button type="button" onClick={play} className="relative shrink-0 md:pointer-events-none" aria-label={`Play ${t.title}`} tabIndex={-1}>
            <Artwork src={t.album?.coverSmall || t.album?.cover} alt={t.album?.title || t.title} kind="track" className="h-10 w-10" rounded="rounded" />
            {active && (
              <span className="absolute inset-0 flex items-center justify-center rounded bg-black/50 md:hidden">
                <Equalizer playing={playing} />
              </span>
            )}
          </button>
        )}
        <div className="min-w-0" onClick={(e) => window.matchMedia("(max-width: 767px)").matches && e.target.tagName !== "A" && play()}>
          <div className={`truncate font-medium ${active ? "text-accent" : "text-white"}`}>
            {t.title}
            {t.explicit && <span className="ml-2 rounded-sm bg-white/20 px-1 py-px align-middle text-[10px] font-bold text-white/80" title="Explicit">E</span>}
          </div>
          <div className="truncate text-sm text-muted">
            {!canPlay && <span className="mr-2 rounded bg-white/10 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide">No preview</span>}
            {t.artist?.id ? (
              <Link href={`/artist/${t.artist.id}`} className="hover:text-white hover:underline" onClick={(e) => e.stopPropagation()}>
                {t.artist.name}
              </Link>
            ) : (
              t.artist?.name
            )}
          </div>
        </div>
      </div>

      {showAlbum && (
        <div role="cell" className="hidden min-w-0 truncate text-sm text-muted md:block">
          {extraColumn ? (
            extraColumn.render(t)
          ) : t.album?.id ? (
            <Link href={`/album/${t.album.id}`} className="hover:text-white hover:underline">
              {t.album.title}
            </Link>
          ) : (
            t.album?.title
          )}
        </div>
      )}

      <div role="cell" className="flex items-center justify-end gap-1">
        <HeartButton item={t} type="track" size="h-4 w-4" className="opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100 md:aria-pressed:opacity-100" />
        <span className="hidden min-w-12 whitespace-nowrap text-right text-sm tabular-nums text-muted sm:inline">{t.playedAt ? timeAgo(t.playedAt) : formatDuration(t.duration)}</span>
        <TrackMenu track={t} onRemove={onRemove ? () => onRemove(t) : undefined} />
      </div>
    </div>
  );
}
