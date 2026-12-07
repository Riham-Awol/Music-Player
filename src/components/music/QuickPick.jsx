"use client";
import { Play, Pause } from "lucide-react";
import Artwork from "@/components/ui/Artwork";
import { usePlayer } from "@/store/player";
import { toast } from "@/store/ui";

/** Compact tile used for "jump back in" items on the home page. */
export default function QuickPick({ track, tracks }) {
  const active = usePlayer((s) => s.queue[s.index]?.id === track.id);
  const playing = usePlayer((s) => s.isPlaying) && active;
  const play = () => {
    const st = usePlayer.getState();
    if (active) return st.togglePlay();
    if (!st.playTrack(track, tracks, { context: { type: "recent", id: "recent", title: "Recently played", href: "/recent" } })) {
      toast("No preview is available for this track.");
    }
  };
  return (
    <button onClick={play} className="group flex items-center gap-3 overflow-hidden rounded-md bg-white/[0.07] pr-3 text-left transition hover:bg-white/[0.14]">
      <Artwork src={track.album?.coverSmall || track.album?.cover} alt={track.title} kind="track" className="h-14 w-14 shrink-0 sm:h-16 sm:w-16" rounded="rounded-none" />
      <div className="min-w-0 flex-1">
        <div className={`truncate text-sm font-bold ${active ? "text-accent" : ""}`}>{track.title}</div>
        <div className="truncate text-xs text-muted">{track.artist?.name}</div>
      </div>
      <span className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent shadow-lg sm:flex ${playing ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
        {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 translate-x-px fill-current" />}
      </span>
    </button>
  );
}
