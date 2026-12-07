"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import Artwork from "@/components/ui/Artwork";
import { PlayButton } from "@/components/ui/Buttons";
import { usePlayer } from "@/store/player";
import { toast } from "@/store/ui";
import { loadCollectionTracks, collectionHref } from "@/lib/collections";

/** Card for albums, artists and playlists with a hover play button. */
export default function MediaCard({ kind, id, title, subtitle, image, className = "", priority = false }) {
  const [loading, setLoading] = useState(false);
  const isThis = usePlayer((s) => s.context?.type === kind && s.context?.id === id);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const playingThis = isThis && isPlaying;
  const href = collectionHref(kind, id);

  const play = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const st = usePlayer.getState();
    if (isThis) return st.togglePlay();
    setLoading(true);
    try {
      const tracks = await loadCollectionTracks(kind, id);
      const ok = st.playTracks(tracks, 0, { context: { type: kind, id, title, href } });
      if (!ok) toast("No previews are available for this.", { type: "error" });
    } catch (err) {
      toast(err.message, { type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.15 }} className={`group relative rounded-lg bg-card/40 p-3 transition hover:bg-card-hover ${className}`}>
      <div className="relative">
        <Link href={href} tabIndex={-1} aria-hidden="true">
          <Artwork src={image} alt={title} kind={kind === "user-playlist" ? "playlist" : kind} className="aspect-square w-full shadow-lg shadow-black/40" priority={priority} />
        </Link>
        <div
          className={`absolute bottom-2 right-2 z-10 transition duration-200 ${
            playingThis || loading
              ? "opacity-100"
              : "opacity-100 md:translate-y-2 md:opacity-0 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100 md:group-hover:translate-y-0 md:group-hover:opacity-100"
          }`}
        >
          <PlayButton size="md" playing={playingThis} loading={loading} onClick={play} label={playingThis ? `Pause ${title}` : `Play ${title}`} />
        </div>
      </div>
      <Link href={href} className="mt-3 block min-w-0 outline-none after:absolute after:inset-0 after:content-['']" aria-label={`${title}${subtitle ? `, ${subtitle}` : ""}`}>
        <div className="truncate font-semibold">{title}</div>
        {subtitle && <div className="mt-0.5 line-clamp-2 text-sm text-muted">{subtitle}</div>}
      </Link>
    </motion.div>
  );
}
