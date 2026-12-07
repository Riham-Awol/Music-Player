import { HeroSkeleton, TrackListSkeleton, Skeleton } from "@/components/ui/Skeleton";

export default function CollectionLoading() {
  return (
    <div>
      <HeroSkeleton />
      <Skeleton className="my-6 h-14 w-14 rounded-full" />
      <TrackListSkeleton count={10} />
    </div>
  );
}
