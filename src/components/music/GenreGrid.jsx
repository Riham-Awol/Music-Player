"use client";
import Link from "next/link";
import useSWR from "swr";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";

const COLORS = ["#7c3aed", "#db2777", "#0891b2", "#ea580c", "#16a34a", "#4f46e5", "#be123c", "#0d9488", "#a21caf", "#ca8a04", "#2563eb", "#9333ea"];

export default function GenreGrid() {
  const { data, error, mutate } = useSWR("/api/music/genres");
  if (error) return <ErrorState error={error} onRetry={() => mutate()} title="Couldn't load genres" />;
  if (!data)
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[16/10]" />
        ))}
      </div>
    );
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
      {data.genres.map((g, i) => (
        <Link
          key={g.id}
          href={`/explore/genre/${g.id}`}
          className="group relative aspect-[16/10] overflow-hidden rounded-lg p-3 transition hover:scale-[1.02]"
          style={{ background: COLORS[i % COLORS.length] }}
        >
          <span className="relative z-10 text-lg font-extrabold leading-tight drop-shadow">{g.name}</span>
          {g.picture && (
            <img
              src={g.picture}
              alt=""
              loading="lazy"
              onError={(e) => (e.currentTarget.style.display = "none")}
              className="absolute -bottom-2 -right-4 h-[70%] rotate-[25deg] rounded-md shadow-xl transition group-hover:rotate-[20deg]"
            />
          )}
        </Link>
      ))}
    </div>
  );
}
