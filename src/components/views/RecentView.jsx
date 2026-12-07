"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { History, Trash2 } from "lucide-react";
import TrackList from "@/components/music/TrackList";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Buttons";
import { TrackListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { useRecent } from "@/hooks/useRecent";
import { useLocalHistory } from "@/store/local-history";
import { api } from "@/lib/fetcher";
import { dayLabel } from "@/lib/format";
import { toast } from "@/store/ui";

export default function RecentView() {
  const [limit, setLimit] = useState(100);
  const recent = useRecent(limit);
  const [confirm, setConfirm] = useState(false);

  const groups = useMemo(() => {
    const out = [];
    for (const item of recent.items) {
      const label = dayLabel(item.playedAt);
      let g = out[out.length - 1];
      if (!g || g.label !== label) out.push((g = { label, tracks: [] }));
      g.tracks.push({ ...item.track, playedAt: item.playedAt });
    }
    return out;
  }, [recent.items]);

  const clear = async () => {
    setConfirm(false);
    if (recent.source === "account") {
      try {
        await api("/api/history", { method: "DELETE" });
        recent.mutate();
      } catch (e) {
        return toast(e.message, { type: "error" });
      }
    } else useLocalHistory.getState().clear();
    toast("Listening history cleared");
  };

  return (
    <div className="pt-2">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Recently played</h1>
          <p className="mt-1 text-sm text-muted">
            {recent.source === "account" ? "Your listening history, saved to your account." : (
              <>
                Saved on this device only. <Link href="/login?next=/recent" className="underline hover:text-white">Log in</Link> to keep it across devices.
              </>
            )}
          </p>
        </div>
        {recent.items.length > 0 && (
          <Button variant="outline" onClick={() => setConfirm(true)}>
            <Trash2 className="h-4 w-4" /> Clear history
          </Button>
        )}
      </div>
      {recent.error ? (
        <ErrorState error={recent.error} onRetry={() => recent.mutate?.()} />
      ) : recent.isLoading ? (
        <TrackListSkeleton />
      ) : !recent.items.length ? (
        <EmptyState icon={History} title="Nothing played yet" action={<Link href="/explore" className="rounded-full bg-white px-5 py-2.5 text-sm font-bold text-black">Explore music</Link>}>
          Songs you listen to will show up here.
        </EmptyState>
      ) : (
        <>
          {groups.map((g) => (
            <section key={g.label} className="mb-8">
              <h2 className="mb-2 text-lg font-bold">{g.label}</h2>
              <TrackList
                tracks={g.tracks}
                showNumbers={false}
                context={{ type: "recent", id: "recent", title: "Recently played", href: "/recent" }}
                extraColumn={{ label: "Album", render: (t) => t.album?.title }}
              />
            </section>
          ))}
          {recent.total > recent.items.length && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setLimit((l) => Math.min(l + 100, 500))}>Show more</Button>
            </div>
          )}
        </>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Clear listening history?" size="sm">
        <p className="text-muted">This removes your listening history{recent.source === "account" ? " from your account" : " on this device"}. Recommendations will become less personal.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
          <Button variant="danger" onClick={clear}>Clear</Button>
        </div>
      </Modal>
    </div>
  );
}
