import Artwork from "@/components/ui/Artwork";

/** Big header with artwork and gradient backdrop for albums & playlists. */
export default function CollectionHeader({ image, kind = "album", label, title, children, hue = 270 }) {
  return (
    <div className="relative -mx-4 -mt-16 px-4 pb-2 pt-20 md:-mx-6 md:px-6">
      <div className="absolute inset-0 -z-0" style={{ background: `linear-gradient(180deg, hsl(${hue} 55% 35% / 0.85), hsl(${hue} 40% 12% / 0.4) 75%, transparent)` }} aria-hidden />
      <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-end">
        <Artwork src={image} alt={title} kind={kind} className="h-48 w-48 shrink-0 shadow-2xl shadow-black/60 md:h-56 md:w-56" priority />
        <div className="min-w-0 text-center sm:text-left">
          {label && <p className="text-xs font-bold uppercase tracking-wider text-white/80">{label}</p>}
          <h1 className={`mt-1 font-extrabold tracking-tight ${title.length > 30 ? "text-3xl md:text-4xl" : "text-4xl md:text-6xl"} line-clamp-2 break-words`}>{title}</h1>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-sm text-white/80 sm:justify-start">{children}</div>
        </div>
      </div>
    </div>
  );
}

export const Dot = () => <span aria-hidden>•</span>;
