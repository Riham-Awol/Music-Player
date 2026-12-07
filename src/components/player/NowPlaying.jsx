"use client";
import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ListPlus } from "lucide-react";
import { useUI } from "@/store/ui";
import { usePlayer, useCurrentTrack } from "@/store/player";
import { useLibrary } from "@/store/library";
import Artwork from "@/components/ui/Artwork";
import HeartButton from "@/components/ui/HeartButton";
import { TransportControls, ProgressBar, VolumeControl } from "@/components/player/Controls";
import Lyrics from "@/components/player/Lyrics";
import QueueList from "@/components/player/QueueList";
import ArtistPanel from "@/components/player/ArtistPanel";

const TABS = [
  { id: "lyrics", label: "Lyrics" },
  { id: "queue", label: "Up next" },
  { id: "about", label: "Artist" },
];

/** Full-screen "now playing" view (expanded player) with lyrics, queue and artist tabs. */
export default function NowPlaying() {
  const open = useUI((s) => s.nowPlaying);
  const tab = useUI((s) => s.nowPlayingTab);
  const track = useCurrentTrack();
  const context = usePlayer((s) => s.context);
  const close = useUI((s) => s.closeNowPlaying);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close]);

  useEffect(() => {
    if (open && !track) close();
  }, [open, track, close]);

  return (
    <AnimatePresence>
      {open && track && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Now playing"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 32, stiffness: 300 }}
          className="fixed inset-0 z-[70] flex flex-col overflow-hidden bg-bg"
        >
          {/* Ambient background from the artwork */}
          <div className="pointer-events-none absolute inset-0 -z-10">
            {track.album?.cover && <img src={track.album.cover} alt="" aria-hidden className="h-full w-full scale-125 object-cover opacity-40 blur-3xl" />}
            <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-bg/80 to-bg" />
          </div>

          <motion.header
            className="flex items-center justify-between px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] md:px-8"
            onPanEnd={(_, info) => info.offset.y > 80 && close()}
          >
            <button onClick={close} aria-label="Close now playing" className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white">
              <ChevronDown className="h-6 w-6" />
            </button>
            <div className="min-w-0 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-widest text-white/60">Playing from</div>
              <div className="truncate text-sm font-bold">
                {context?.href ? (
                  <Link href={context.href} onClick={close} className="hover:underline">
                    {context.title}
                  </Link>
                ) : (
                  context?.title || "Your queue"
                )}
              </div>
            </div>
            <button
              onClick={() => useLibrary.getState().requireAuth("Sign in to add songs to playlists.") && useUI.getState().openPlaylistPicker(track)}
              aria-label="Add to playlist"
              className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <ListPlus className="h-6 w-6" />
            </button>
          </motion.header>

          <div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-6 overflow-y-auto px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:grid-rows-1 md:gap-12 md:overflow-hidden md:px-12 md:pb-10">
            {/* Left: artwork + controls */}
            <div className="flex flex-col items-center justify-center md:justify-center">
              <motion.div key={track.id} initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.35 }} className="w-full max-w-[min(78vw,440px)]">
                <Artwork src={track.album?.cover} alt={track.album?.title || track.title} kind="track" className="aspect-square w-full shadow-2xl shadow-black/60" rounded="rounded-xl" priority />
              </motion.div>
              <div className="mt-6 flex w-full max-w-[440px] items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-2xl font-extrabold">{track.title}</h2>
                  {track.artist?.id ? (
                    <Link href={`/artist/${track.artist.id}`} onClick={close} className="truncate text-white/70 hover:text-white hover:underline">
                      {track.artist.name}
                    </Link>
                  ) : (
                    <p className="truncate text-white/70">{track.artist?.name}</p>
                  )}
                </div>
                <HeartButton item={track} size="h-6 w-6" />
              </div>
              <div className="mt-4 w-full max-w-[440px]">
                <ProgressBar />
                <p className="mt-1 text-center text-[11px] text-white/50">30-second preview</p>
              </div>
              <div className="mt-3 w-full max-w-[440px]">
                <TransportControls size="lg" />
              </div>
              <VolumeControl className="mt-4 hidden md:flex" />
            </div>

            {/* Right: tabs */}
            <div className="flex min-h-[60vh] flex-col md:min-h-0">
              <div role="tablist" aria-label="Now playing details" className="mb-4 flex gap-2">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => useUI.getState().setNowPlayingTab(t.id)}
                    className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === t.id ? "bg-white text-black" : "bg-white/10 text-white hover:bg-white/20"}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto pr-1">
                {tab === "lyrics" && <Lyrics track={track} large />}
                {tab === "queue" && <QueueList />}
                {tab === "about" && <ArtistPanel track={track} />}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
