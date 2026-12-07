"use client";
import { Play, Pause, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { usePlayer, useCurrentTrack } from "@/store/player";
import { useUI } from "@/store/ui";
import Artwork from "@/components/ui/Artwork";
import HeartButton from "@/components/ui/HeartButton";

/** Compact mobile player docked above the bottom navigation. */
export default function MiniPlayer() {
  const track = useCurrentTrack();
  const isPlaying = usePlayer((s) => s.isPlaying);
  const buffering = usePlayer((s) => s.buffering);
  const progress = usePlayer((s) => (s.duration ? s.currentTime / s.duration : 0));
  if (!track) return null;
  return (
    <motion.div
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={0.2}
      onDragEnd={(_, info) => info.offset.y < -40 && useUI.getState().openNowPlaying()}
      className="fixed inset-x-2 bottom-[calc(64px+env(safe-area-inset-bottom))] z-40 overflow-hidden rounded-lg bg-gradient-to-r from-accent-2/90 to-[#3b1d6e] shadow-xl md:hidden"
    >
      <div className="flex items-center gap-3 p-2" onClick={() => useUI.getState().openNowPlaying()} role="button" tabIndex={0} aria-label="Open now playing" onKeyDown={(e) => e.key === "Enter" && useUI.getState().openNowPlaying()}>
        <Artwork src={track.album?.coverSmall || track.album?.cover} alt={track.title} kind="track" className="h-10 w-10" rounded="rounded" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{track.title}</div>
          <div className="truncate text-xs text-white/70">{track.artist?.name}</div>
        </div>
        <HeartButton item={track} size="h-5 w-5" className="text-white/80" />
        <button
          onClick={(e) => {
            e.stopPropagation();
            usePlayer.getState().togglePlay();
          }}
          aria-label={isPlaying ? "Pause" : "Play"}
          className="p-2"
        >
          {buffering && isPlaying ? <Loader2 className="h-6 w-6 animate-spin" /> : isPlaying ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 fill-current" />}
        </button>
      </div>
      <div className="absolute inset-x-2 bottom-0 h-[2px] rounded bg-white/20">
        <div className="h-full rounded bg-white" style={{ width: `${progress * 100}%` }} />
      </div>
    </motion.div>
  );
}
