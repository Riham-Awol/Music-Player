"use client";
import { useState } from "react";
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, Volume2, Volume1, VolumeX, Loader2 } from "lucide-react";
import { usePlayer } from "@/store/player";
import { formatDuration } from "@/lib/format";

export function ProgressBar({ className = "", showTimes = true }) {
  const currentTime = usePlayer((s) => s.currentTime);
  const duration = usePlayer((s) => s.duration);
  const hasTrack = usePlayer((s) => s.index >= 0);
  const [drag, setDrag] = useState(null);
  const value = drag ?? currentTime;
  const pct = duration ? (value / duration) * 100 : 0;
  return (
    <div className={`flex w-full items-center gap-2 ${className}`}>
      {showTimes && <span className="w-10 text-right text-[11px] tabular-nums text-muted">{formatDuration(value)}</span>}
      <input
        type="range"
        className="range flex-1"
        min={0}
        max={duration || 0}
        step={0.1}
        value={value}
        disabled={!hasTrack || !duration}
        style={{ "--pct": `${pct}%` }}
        aria-label="Seek"
        aria-valuetext={`${formatDuration(value)} of ${formatDuration(duration)}`}
        onChange={(e) => setDrag(Number(e.target.value))}
        onPointerUp={() => {
          if (drag !== null) usePlayer.getState().seek(drag);
          setDrag(null);
        }}
        onKeyUp={() => {
          if (drag !== null) usePlayer.getState().seek(drag);
          setDrag(null);
        }}
        onBlur={() => setDrag(null)}
      />
      {showTimes && <span className="w-10 text-[11px] tabular-nums text-muted">{formatDuration(duration)}</span>}
    </div>
  );
}

export function TransportControls({ size = "md" }) {
  const isPlaying = usePlayer((s) => s.isPlaying);
  const buffering = usePlayer((s) => s.buffering);
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const hasTrack = usePlayer((s) => s.index >= 0);
  const st = usePlayer.getState;
  const big = size === "lg";
  const ic = big ? "h-6 w-6" : "h-[18px] w-[18px]";
  const RepeatIcon = repeat === "one" ? Repeat1 : Repeat;
  const btn = "relative rounded-full p-2 transition disabled:opacity-40";
  return (
    <div className={`flex items-center justify-center ${big ? "gap-6" : "gap-4"}`}>
      <button
        type="button"
        onClick={() => st().toggleShuffle()}
        aria-pressed={shuffle}
        aria-label={shuffle ? "Disable shuffle" : "Enable shuffle"}
        title="Shuffle (S)"
        className={`${btn} ${shuffle ? "text-accent" : "text-muted hover:text-white"}`}
      >
        <Shuffle className={ic} />
        {shuffle && <span className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent" />}
      </button>
      <button type="button" onClick={() => st().previous()} disabled={!hasTrack} aria-label="Previous" title="Previous (Shift+←)" className={`${btn} text-muted hover:text-white`}>
        <SkipBack className={`${ic} fill-current`} />
      </button>
      <button
        type="button"
        onClick={() => st().togglePlay()}
        disabled={!hasTrack}
        aria-label={isPlaying ? "Pause" : "Play"}
        title="Play/Pause (Space)"
        className={`flex items-center justify-center rounded-full bg-white text-black transition hover:scale-105 active:scale-95 disabled:opacity-40 ${big ? "h-16 w-16" : "h-9 w-9"}`}
      >
        {buffering && isPlaying ? (
          <Loader2 className={`${big ? "h-7 w-7" : "h-4 w-4"} animate-spin`} />
        ) : isPlaying ? (
          <Pause className={`${big ? "h-7 w-7" : "h-4 w-4"} fill-current`} />
        ) : (
          <Play className={`${big ? "h-7 w-7" : "h-4 w-4"} translate-x-[1px] fill-current`} />
        )}
      </button>
      <button type="button" onClick={() => st().next()} disabled={!hasTrack} aria-label="Next" title="Next (Shift+→)" className={`${btn} text-muted hover:text-white`}>
        <SkipForward className={`${ic} fill-current`} />
      </button>
      <button
        type="button"
        onClick={() => st().cycleRepeat()}
        aria-label={`Repeat: ${repeat}`}
        title={`Repeat ${repeat === "off" ? "off" : repeat === "all" ? "all" : "one"} (R)`}
        className={`${btn} ${repeat !== "off" ? "text-accent" : "text-muted hover:text-white"}`}
      >
        <RepeatIcon className={ic} />
        {repeat !== "off" && <span className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent" />}
      </button>
    </div>
  );
}

export function VolumeControl({ className = "" }) {
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const v = muted ? 0 : volume;
  const Icon = v === 0 ? VolumeX : v < 0.5 ? Volume1 : Volume2;
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button type="button" onClick={() => usePlayer.getState().toggleMute()} aria-label={muted ? "Unmute" : "Mute"} title="Mute (M)" className="rounded-full p-1.5 text-muted hover:text-white">
        <Icon className="h-[18px] w-[18px]" />
      </button>
      <input
        type="range"
        className="range w-24"
        min={0}
        max={1}
        step={0.01}
        value={v}
        style={{ "--pct": `${v * 100}%` }}
        aria-label="Volume"
        aria-valuetext={`${Math.round(v * 100)}%`}
        onChange={(e) => usePlayer.getState().setVolume(Number(e.target.value))}
      />
    </div>
  );
}
