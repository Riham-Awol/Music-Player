"use client";
import { Heart } from "lucide-react";
import { motion } from "framer-motion";
import { useLibrary } from "@/store/library";

export default function HeartButton({ type = "track", item, className = "", size = "h-5 w-5" }) {
  const active = useLibrary((s) => s.favorites[{ track: "tracks", album: "albums", artist: "artists" }[type]].has(item?.id));
  const toggle = useLibrary((s) => s.toggleFavorite);
  if (!item) return null;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.8 }}
      onClick={(e) => {
        e.stopPropagation();
        toggle(type, item);
      }}
      aria-pressed={active}
      aria-label={active ? "Remove from Favorites" : "Save to Favorites"}
      title={active ? "Remove from Favorites" : "Save to Favorites"}
      className={`rounded-full p-1.5 transition hover:scale-110 ${active ? "text-accent" : "text-muted hover:text-white"} ${className}`}
    >
      <Heart className={`${size} ${active ? "fill-current" : ""}`} aria-hidden />
    </motion.button>
  );
}
