"use client";
import { useState } from "react";
import { Music2, User, ListMusic, Disc3 } from "lucide-react";

const ICONS = { track: Music2, album: Disc3, artist: User, playlist: ListMusic };

function hue(str = "") {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
  return h;
}

/**
 * Artwork with a graceful fallback: if the URL is missing or fails to load,
 * render a generated gradient tile instead of a broken image.
 */
export default function Artwork({ src, alt = "", kind = "album", className = "", rounded, priority = false, iconSize = "40%" }) {
  const [failed, setFailed] = useState(null);
  const radius = rounded || (kind === "artist" ? "rounded-full" : "rounded-md");
  const Icon = ICONS[kind] || Music2;
  const showImg = src && failed !== src;
  const h = hue(alt);
  return (
    <div className={`relative overflow-hidden bg-card ${radius} ${className}`}>
      {showImg ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onError={() => setFailed(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full items-center justify-center"
          style={{ background: `linear-gradient(135deg, hsl(${h} 55% 32%), hsl(${(h + 50) % 360} 60% 18%))` }}
        >
          <Icon className="text-white/70" style={{ width: iconSize, height: iconSize }} aria-hidden />
        </div>
      )}
    </div>
  );
}
