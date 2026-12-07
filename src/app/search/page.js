import { Suspense } from "react";
import SearchView from "@/components/views/SearchView";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata = { title: "Search" };

export default function SearchPage() {
  return (
    <Suspense fallback={<Skeleton className="h-12 max-w-2xl rounded-full" />}>
      <SearchView />
    </Suspense>
  );
}
