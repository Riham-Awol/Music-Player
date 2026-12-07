import { Suspense } from "react";
import FavoritesView from "@/components/views/FavoritesView";
import { TrackListSkeleton } from "@/components/ui/Skeleton";

export const metadata = { title: "Favorites" };

export default function FavoritesPage() {
  return (
    <Suspense fallback={<TrackListSkeleton />}>
      <FavoritesView />
    </Suspense>
  );
}
