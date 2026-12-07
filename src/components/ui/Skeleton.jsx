export function Skeleton({ className = "", style }) {
  return <div className={`animate-pulse rounded-md bg-white/[0.06] ${className}`} style={style} aria-hidden />;
}

export function CardRowSkeleton({ count = 6, round = false }) {
  return (
    <div className="flex gap-4 overflow-hidden" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="w-[160px] shrink-0 sm:w-[180px]">
          <Skeleton className={`aspect-square w-full ${round ? "rounded-full" : ""}`} />
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 12, round = false }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <Skeleton className={`aspect-square w-full ${round ? "rounded-full" : ""}`} />
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function TrackListSkeleton({ count = 8 }) {
  return (
    <div className="space-y-1" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-2 py-2">
          <Skeleton className="h-10 w-10 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <Skeleton className="hidden h-3 w-1/5 md:block" />
          <Skeleton className="h-3 w-10" />
        </div>
      ))}
    </div>
  );
}

export function HeroSkeleton({ round = false }) {
  return (
    <div className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-end md:p-8" aria-busy="true">
      <Skeleton className={`h-48 w-48 shrink-0 md:h-56 md:w-56 ${round ? "rounded-full" : ""}`} />
      <div className="w-full flex-1 space-y-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  );
}
