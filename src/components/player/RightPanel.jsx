"use client";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useUI } from "@/store/ui";
import { useCurrentTrack } from "@/store/player";
import QueueList from "@/components/player/QueueList";
import ArtistPanel from "@/components/player/ArtistPanel";
import Artwork from "@/components/ui/Artwork";
import HeartButton from "@/components/ui/HeartButton";

/** Desktop right panel: current track, queue, artist info and related tracks. */
export default function RightPanel() {
  const open = useUI((s) => s.rightPanel);
  const track = useCurrentTrack();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          key="rp"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 340, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="hidden h-full shrink-0 overflow-hidden rounded-lg bg-sidebar lg:block"
          aria-label="Now playing and queue"
        >
          <div className="h-full w-[340px] overflow-y-auto p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold">Now playing</h2>
              <button onClick={() => useUI.getState().setRightPanel(false)} aria-label="Close panel" className="rounded-full p-1 text-muted hover:bg-white/10 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            {track && (
              <div className="mb-6">
                <Artwork src={track.album?.cover} alt={track.album?.title || track.title} kind="track" className="aspect-square w-full shadow-xl" rounded="rounded-xl" />
                <div className="mt-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xl font-bold">{track.title}</div>
                    <div className="truncate text-sm text-muted">{track.artist?.name}</div>
                  </div>
                  <HeartButton item={track} />
                </div>
              </div>
            )}
            <QueueList />
            {track && (
              <div className="mt-8">
                <ArtistPanel track={track} />
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
