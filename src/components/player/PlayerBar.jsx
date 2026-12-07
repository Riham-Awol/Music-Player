"use client";
import Link from "next/link";
import { Mic2, ListMusic, Maximize2 } from "lucide-react";
import { useCurrentTrack } from "@/store/player";
import { useUI } from "@/store/ui";
import Artwork from "@/components/ui/Artwork";
import HeartButton from "@/components/ui/HeartButton";
import { TransportControls, ProgressBar, VolumeControl } from "@/components/player/Controls";

/** Desktop/tablet persistent player bar. */
export default function PlayerBar() {
  const track = useCurrentTrack();
  const rightPanel = useUI((s) => s.rightPanel);
  const nowPlaying = useUI((s) => s.nowPlaying);
  const ui = useUI.getState;

  return (
    <div className="hidden h-[var(--player-h)] grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)] items-center gap-4 border-t border-white/5 bg-surface px-4 md:grid" role="region" aria-label="Player">
      <div className="flex min-w-0 items-center gap-3">
        {track ? (
          <>
            <button onClick={() => ui().openNowPlaying()} aria-label="Open now playing" className="group relative shrink-0">
              <Artwork src={track.album?.coverSmall || track.album?.cover} alt={track.album?.title || track.title} kind="track" className="h-14 w-14 shadow-md" />
              <span className="absolute inset-0 hidden items-center justify-center rounded-md bg-black/50 group-hover:flex">
                <Maximize2 className="h-4 w-4" />
              </span>
            </button>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">
                {track.album?.id ? (
                  <Link href={`/album/${track.album.id}`} className="hover:underline">
                    {track.title}
                  </Link>
                ) : (
                  track.title
                )}
              </div>
              <div className="truncate text-xs text-muted">
                {track.artist?.id ? (
                  <Link href={`/artist/${track.artist.id}`} className="hover:text-white hover:underline">
                    {track.artist.name}
                  </Link>
                ) : (
                  track.artist?.name
                )}
                <span className="ml-2 rounded bg-white/10 px-1 py-px text-[10px] uppercase tracking-wide text-subtle" title="30-second preview">Preview</span>
              </div>
            </div>
            <HeartButton item={track} size="h-4 w-4" />
          </>
        ) : (
          <p className="text-sm text-subtle">Pick something to play</p>
        )}
      </div>

      <div className="flex flex-col items-center gap-1">
        <TransportControls />
        <ProgressBar className="max-w-[640px]" />
      </div>

      <div className="flex items-center justify-end gap-1">
        <button
          onClick={() => (nowPlaying && useUI.getState().nowPlayingTab === "lyrics" ? ui().closeNowPlaying() : ui().openNowPlaying("lyrics"))}
          aria-label="Lyrics"
          title="Lyrics (L)"
          disabled={!track}
          className="rounded-full p-2 text-muted hover:text-white disabled:opacity-40"
        >
          <Mic2 className="h-[18px] w-[18px]" />
        </button>
        <button
          onClick={() => ui().toggleRightPanel()}
          aria-label="Queue"
          aria-pressed={rightPanel}
          title="Queue (Q)"
          className={`rounded-full p-2 ${rightPanel ? "text-accent" : "text-muted hover:text-white"}`}
        >
          <ListMusic className="h-[18px] w-[18px]" />
        </button>
        <VolumeControl className="hidden lg:flex" />
        <button onClick={() => ui().openNowPlaying()} disabled={!track} aria-label="Full screen player" title="Full screen" className="rounded-full p-2 text-muted hover:text-white disabled:opacity-40">
          <Maximize2 className="h-[18px] w-[18px]" />
        </button>
      </div>
    </div>
  );
}
