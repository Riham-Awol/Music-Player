import { Skeleton, TrackListSkeleton, CardRowSkeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div>
      <Skeleton className="-mx-4 -mt-16 h-[300px] rounded-none md:-mx-6 md:h-[380px]" />
      <Skeleton className="my-6 h-14 w-14 rounded-full" />
      <TrackListSkeleton count={5} />
      <div className="mt-10"><CardRowSkeleton /></div>
    </div>
  );
}
