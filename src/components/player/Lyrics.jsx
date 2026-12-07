"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { Mic2, RotateCcw, Info } from "lucide-react";
import { usePlayer } from "@/store/player";
import { fetcher } from "@/lib/fetcher";
import { Skeleton } from "@/components/ui/Skeleton";

const OFFSETS_KEY = "melody-lyric-offsets";
const readOffsets = () => {
  try {
    return JSON.parse(localStorage.getItem(OFFSETS_KEY) || "{}");
  } catch {
    return {};
  }
};

/**
 * Lyrics from LRCLIB. With timestamps, the current line is highlighted.
 * Previews are 30-second excerpts whose position in the song isn't published,
 * so the user can tap the line they hear to align the timing (saved per track).
 */
export default function Lyrics({ track, large = false }) {
  const currentTime = usePlayer((s) => s.currentTime);
  const containerRef = useRef(null);
  const [offsets, setOffsets] = useState(() => (typeof window === "undefined" ? {} : readOffsets()));
  const offset = track ? offsets[track.id] : undefined;

  const key = track
    ? `/api/music/lyrics?${new URLSearchParams({
        artist: track.artist?.name || "",
        track: track.title,
        ...(track.album?.title ? { album: track.album.title } : {}),
        ...(track.duration ? { duration: String(Math.round(track.duration)) } : {}),
      })}`
    : null;
  const { data, error, isLoading } = useSWR(key, fetcher, { revalidateOnFocus: false, shouldRetryOnError: false });

  const lines = data?.synced;
  const t = currentTime + (offset || 0);
  const activeIndex = useMemo(() => {
    if (!lines || offset === undefined) return -1;
    let i = -1;
    for (let k = 0; k < lines.length; k++) {
      if (lines[k].time <= t) i = k;
      else break;
    }
    return i;
  }, [lines, t, offset]);

  useEffect(() => {
    if (activeIndex < 0 || !containerRef.current) return;
    const el = containerRef.current.querySelector(`[data-line="${activeIndex}"]`);
    if (el) {
      const c = containerRef.current;
      c.scrollTo({ top: el.offsetTop - c.clientHeight / 2 + el.clientHeight / 2, behavior: "smooth" });
    }
  }, [activeIndex]);

  const saveOffset = (value) => {
    const next = { ...readOffsets() };
    if (value === undefined) delete next[track.id];
    else next[track.id] = value;
    const keys = Object.keys(next);
    if (keys.length > 300) delete next[keys[0]];
    localStorage.setItem(OFFSETS_KEY, JSON.stringify(next));
    setOffsets(next);
  };

  if (!track) return null;
  const size = large ? "text-2xl md:text-3xl" : "text-lg";

  if (isLoading)
    return (
      <div className="space-y-4 p-2" aria-busy="true">
        {[80, 60, 90, 50, 70, 65].map((w, i) => (
          <Skeleton key={i} className="h-6" style={{ width: `${w}%` }} />
        ))}
      </div>
    );

  if (error || !data?.found || (!data.plain && !data.synced && !data.instrumental))
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Mic2 className="mb-3 h-10 w-10 text-subtle" />
        <p className="font-semibold">{error ? "Lyrics are unavailable right now" : "No lyrics found for this song"}</p>
        <p className="mt-1 text-sm text-muted">{error ? "The lyrics service couldn't be reached. Try again later." : "LRCLIB doesn't have lyrics for this track yet."}</p>
      </div>
    );

  if (data.instrumental && !data.plain) return <p className="py-16 text-center text-lg font-semibold text-muted">♪ Instrumental ♪</p>;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {lines && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="rounded-full bg-accent/20 px-2 py-0.5 font-semibold text-accent-soft">Synced lyrics</span>
          {offset === undefined ? (
            <span className="inline-flex items-center gap-1">
              <Info className="h-3.5 w-3.5" /> Previews are 30-second clips — tap the line you&apos;re hearing to sync.
            </span>
          ) : (
            <button onClick={() => saveOffset(undefined)} className="inline-flex items-center gap-1 hover:text-white">
              <RotateCcw className="h-3.5 w-3.5" /> Reset sync
            </button>
          )}
        </div>
      )}
      <div ref={containerRef} className={`lyrics-mask relative min-h-0 flex-1 overflow-y-auto py-[20vh] ${large ? "" : "max-h-[60vh]"}`}>
        {lines ? (
          <ol className="space-y-3">
            {lines.map((l, i) => (
              <li key={i} data-line={i}>
                <button
                  type="button"
                  onClick={() => saveOffset(l.time - currentTime)}
                  className={`text-left font-bold leading-snug transition-all duration-300 ${size} ${
                    i === activeIndex ? "scale-[1.02] text-white" : i < activeIndex ? "text-white/40" : "text-white/55 hover:text-white/80"
                  }`}
                >
                  {l.text || "♪"}
                </button>
              </li>
            ))}
          </ol>
        ) : (
          <p className={`whitespace-pre-line font-bold leading-relaxed text-white/85 ${size}`}>{data.plain}</p>
        )}
      </div>
      <p className="mt-3 text-[11px] text-subtle">
        Lyrics provided by{" "}
        <a href={data.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
          {data.source}
        </a>
      </p>
    </div>
  );
}
