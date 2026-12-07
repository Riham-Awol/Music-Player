"use client";
import Link from "next/link";
import { X, ChevronUp, ChevronDown, ListX } from "lucide-react";
import { Reorder, useDragControls } from "framer-motion";
import { GripVertical } from "lucide-react";
import { usePlayer } from "@/store/player";
import Artwork from "@/components/ui/Artwork";
import { Equalizer } from "@/components/ui/Buttons";
import { formatDuration } from "@/lib/format";

function Row({ item, index, isCurrent, playing, onPlay, upcomingIndex, upcomingCount }) {
  const controls = useDragControls();
  const st = usePlayer.getState;
  const content = (
    <div className={`group flex items-center gap-3 rounded-md p-2 hover:bg-white/[0.07] ${isCurrent ? "bg-white/[0.05]" : ""}`}>
      {!isCurrent && (
        <button
          type="button"
          onPointerDown={(e) => controls.start(e)}
          aria-label="Drag to reorder"
          className="cursor-grab touch-none text-subtle hover:text-white active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      )}
      <button type="button" onClick={onPlay} className="relative shrink-0" aria-label={`Play ${item.title}`}>
        <Artwork src={item.album?.coverSmall || item.album?.cover} alt={item.title} kind="track" className="h-10 w-10" rounded="rounded" />
        {isCurrent && (
          <span className="absolute inset-0 flex items-center justify-center rounded bg-black/50">
            <Equalizer playing={playing} />
          </span>
        )}
      </button>
      <div className="min-w-0 flex-1 cursor-pointer" onClick={onPlay}>
        <div className={`truncate text-sm font-medium ${isCurrent ? "text-accent" : ""}`}>{item.title}</div>
        <div className="truncate text-xs text-muted">{item.artist?.name}</div>
      </div>
      <span className="text-xs tabular-nums text-subtle group-hover:hidden">{formatDuration(item.duration)}</span>
      {!isCurrent && (
        <div className="hidden items-center group-hover:flex group-focus-within:flex">
          <button type="button" disabled={upcomingIndex === 0} onClick={() => st().moveInQueue(item.qkey, index - 1)} aria-label="Move up" className="rounded p-1 text-muted hover:text-white disabled:opacity-30">
            <ChevronUp className="h-4 w-4" />
          </button>
          <button type="button" disabled={upcomingIndex === upcomingCount - 1} onClick={() => st().moveInQueue(item.qkey, index + 1)} aria-label="Move down" className="rounded p-1 text-muted hover:text-white disabled:opacity-30">
            <ChevronDown className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => st().removeFromQueue(item.qkey)} aria-label={`Remove ${item.title} from queue`} className="rounded p-1 text-muted hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
  if (isCurrent) return content;
  return (
    <Reorder.Item value={item} dragListener={false} dragControls={controls} as="li" className="list-none">
      {content}
    </Reorder.Item>
  );
}

/** Now playing + upcoming tracks with drag/keyboard reordering and removal. */
export default function QueueList() {
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const context = usePlayer((s) => s.context);
  const current = queue[index];
  const upcoming = queue.slice(index + 1);
  const history = queue.slice(0, Math.max(0, index));

  if (!current) return <p className="px-2 py-8 text-center text-sm text-muted">Your queue is empty. Play something to get started.</p>;

  const onReorder = (newUpcoming) => {
    const st = usePlayer.getState();
    const next = [...st.queue.slice(0, st.index + 1), ...newUpcoming];
    usePlayer.setState({ queue: next });
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="mb-2 px-2 text-sm font-bold text-muted">Now playing</h3>
        <Row item={current} index={index} isCurrent playing={isPlaying} onPlay={() => usePlayer.getState().togglePlay()} />
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between px-2">
          <h3 className="text-sm font-bold text-muted">
            Next up
            {context?.title && (
              <>
                {" "}from{" "}
                {context.href ? (
                  <Link href={context.href} className="text-white hover:underline">
                    {context.title}
                  </Link>
                ) : (
                  <span className="text-white">{context.title}</span>
                )}
              </>
            )}
          </h3>
          {upcoming.length > 0 && (
            <button onClick={() => usePlayer.getState().clearUpcoming()} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-white">
              <ListX className="h-3.5 w-3.5" /> Clear
            </button>
          )}
        </div>
        {upcoming.length === 0 ? (
          <p className="px-2 text-sm text-subtle">Nothing queued. Use “Add to queue” on any song.</p>
        ) : (
          <Reorder.Group axis="y" values={upcoming} onReorder={onReorder} as="ul" className="space-y-0.5">
            {upcoming.map((item, i) => (
              <Row
                key={item.qkey}
                item={item}
                index={index + 1 + i}
                upcomingIndex={i}
                upcomingCount={upcoming.length}
                onPlay={() => usePlayer.getState().playAt(index + 1 + i)}
              />
            ))}
          </Reorder.Group>
        )}
      </div>
      {history.length > 0 && (
        <details className="px-2">
          <summary className="cursor-pointer text-sm font-bold text-muted hover:text-white">Played ({history.length})</summary>
          <ul className="mt-2 space-y-0.5">
            {history.map((item, i) => (
              <li key={item.qkey}>
                <button onClick={() => usePlayer.getState().playAt(i)} className="flex w-full items-center gap-3 rounded-md p-1.5 text-left opacity-70 hover:bg-white/[0.07] hover:opacity-100">
                  <Artwork src={item.album?.coverSmall} alt={item.title} kind="track" className="h-8 w-8" rounded="rounded" />
                  <span className="min-w-0 flex-1 truncate text-sm">{item.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
