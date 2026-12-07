import { describe, it, expect, beforeEach } from "vitest";
import { usePlayer } from "@/store/player";

const tr = (n, preview = true) => ({ id: `dz-${n}`, title: `T${n}`, artist: { name: "A" }, previewUrl: preview ? `https://x/${n}.mp3` : null });
const ids = () => usePlayer.getState().queue.map((q) => q.id);
const cur = () => usePlayer.getState().queue[usePlayer.getState().index]?.id;

describe("player store", () => {
  beforeEach(() => {
    usePlayer.setState({ queue: [], index: -1, shuffle: false, repeat: "off", unavailable: {}, isPlaying: false, originalQueue: null });
  });

  it("queues only playable tracks and starts at the chosen one", () => {
    const list = [tr(1), tr(2, false), tr(3)];
    usePlayer.getState().playTrack(list[2], list);
    expect(ids()).toEqual(["dz-1", "dz-3"]);
    expect(cur()).toBe("dz-3");
    expect(usePlayer.getState().isPlaying).toBe(true);
  });

  it("refuses to play when nothing is playable", () => {
    expect(usePlayer.getState().playTracks([tr(1, false)])).toBe(false);
  });

  it("next stops at the end unless repeat all", () => {
    usePlayer.getState().playTracks([tr(1), tr(2)], 1);
    usePlayer.getState().next();
    expect(usePlayer.getState().isPlaying).toBe(false);
    expect(cur()).toBe("dz-2");
    usePlayer.setState({ repeat: "all", isPlaying: true });
    usePlayer.getState().next();
    expect(cur()).toBe("dz-1");
  });

  it("play next inserts after current; add to queue appends", () => {
    usePlayer.getState().playTracks([tr(1), tr(2)], 0);
    usePlayer.getState().addToQueue(tr(9));
    usePlayer.getState().playNext(tr(5));
    expect(ids()).toEqual(["dz-1", "dz-5", "dz-2", "dz-9"]);
  });

  it("shuffle keeps the current track first and restores order when disabled", () => {
    const list = [1, 2, 3, 4, 5, 6].map((n) => tr(n));
    usePlayer.getState().playTracks(list, 2, { shuffle: false });
    usePlayer.getState().toggleShuffle();
    expect(cur()).toBe("dz-3");
    expect(usePlayer.getState().index).toBe(0);
    expect([...ids()].sort()).toEqual(list.map((t) => t.id).sort());
    usePlayer.getState().toggleShuffle();
    expect(ids()).toEqual(list.map((t) => t.id));
    expect(cur()).toBe("dz-3");
  });

  it("remove and move keep the current track pointer correct", () => {
    usePlayer.getState().playTracks([tr(1), tr(2), tr(3), tr(4)], 2);
    const q = usePlayer.getState().queue;
    usePlayer.getState().removeFromQueue(q[0].qkey);
    expect(cur()).toBe("dz-3");
    usePlayer.getState().moveInQueue(usePlayer.getState().queue[2].qkey, 0);
    expect(ids()).toEqual(["dz-4", "dz-2", "dz-3"]);
    expect(cur()).toBe("dz-3");
  });

  it("cycles repeat modes and skips unavailable tracks", () => {
    const s = usePlayer.getState();
    s.cycleRepeat();
    expect(usePlayer.getState().repeat).toBe("all");
    usePlayer.getState().cycleRepeat();
    expect(usePlayer.getState().repeat).toBe("one");
    usePlayer.getState().markUnavailable("dz-1");
    usePlayer.getState().playTracks([tr(1), tr(2)]);
    expect(ids()).toEqual(["dz-2"]);
  });
});
