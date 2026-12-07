"use client";
/**
 * Global player state (Zustand). The <AudioEngine> component owns the actual
 * HTML5 <audio> element and reacts to this state; UI components only read
 * state and call actions, so playback survives page navigation.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { isPlayable } from "@/lib/track";

let audioEl = null;
export function registerAudio(el) {
  audioEl = el;
}
export function getAudio() {
  return audioEl;
}

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Each queue entry gets a unique key so the same track can appear twice.
let keySeq = 0;
const withKey = (t) => ({ ...t, qkey: `${t.id}:${Date.now().toString(36)}:${(keySeq++).toString(36)}` });

export const usePlayer = create(
  persist(
    (set, get) => ({
      queue: [],
      index: -1,
      originalQueue: null, // order before shuffle was enabled
      playNonce: 0, // bump to force (re)loading the current track
      isPlaying: false,
      buffering: false,
      currentTime: 0,
      duration: 0,
      volume: 0.8,
      muted: false,
      shuffle: false,
      repeat: "off", // "off" | "all" | "one"
      unavailable: {}, // trackId -> true for tracks that failed to play this session
      context: null, // { type, id, title, href } of where playback started

      current() {
        const { queue, index } = get();
        return queue[index] || null;
      },

      canPlay(track) {
        return isPlayable(track) && !get().unavailable[track.id];
      },

      /**
       * Replace the queue with `tracks` and start at `startIndex`. Only playable
       * tracks are queued. Options: shuffle (defaults to the current shuffle
       * mode), randomStart (shuffle-play: don't pin the start track), context.
       */
      playTracks(tracks, startIndex = 0, { shuffle, randomStart = false, context = null } = {}) {
        const start = tracks[startIndex];
        const playable = tracks.filter((t) => get().canPlay(t));
        if (!playable.length) return false;
        let queue = playable.map(withKey);
        let index = Math.max(0, start ? playable.indexOf(start) : 0);
        const doShuffle = shuffle ?? get().shuffle;
        let originalQueue = null;
        if (doShuffle) {
          originalQueue = queue;
          const first = randomStart ? null : queue[index];
          const rest = shuffleArray(queue.filter((q) => q !== first));
          queue = first ? [first, ...rest] : rest;
          index = 0;
        }
        set((s) => ({
          queue,
          index,
          originalQueue,
          shuffle: doShuffle,
          context,
          isPlaying: true,
          currentTime: 0,
          duration: 0,
          playNonce: s.playNonce + 1,
        }));
        return true;
      },

      /** Play one track, optionally within a list (album, playlist, search results). */
      playTrack(track, contextTracks, options = {}) {
        if (!contextTracks) return get().playTracks([track], 0, options);
        const i = contextTracks.findIndex((t) => t.id === track.id);
        return get().playTracks(contextTracks, Math.max(0, i), options);
      },

      playAt(index) {
        const { queue } = get();
        if (!queue[index]) return;
        set((s) => ({ index, isPlaying: true, currentTime: 0, duration: 0, playNonce: s.playNonce + 1 }));
      },

      togglePlay() {
        const s = get();
        if (s.index < 0 || !s.queue.length) return;
        set({ isPlaying: !s.isPlaying });
      },
      play() {
        if (get().index >= 0) set({ isPlaying: true });
      },
      pause() {
        set({ isPlaying: false });
      },

      /** Advance to the next track; at the end, wrap (repeat all) or stop. */
      next() {
        const { queue, index, repeat } = get();
        if (!queue.length) return;
        let nextIndex = index + 1;
        if (nextIndex >= queue.length) {
          if (repeat !== "all") {
            set({ isPlaying: false, currentTime: 0 });
            const a = getAudio();
            if (a) a.currentTime = 0;
            return;
          }
          nextIndex = 0;
        }
        set((s) => ({ index: nextIndex, isPlaying: true, currentTime: 0, duration: 0, playNonce: s.playNonce + 1 }));
      },

      previous() {
        const a = getAudio();
        const { index, queue, repeat } = get();
        if (a && a.currentTime > 3) {
          a.currentTime = 0;
          return;
        }
        let prev = index - 1;
        if (prev < 0) prev = repeat === "all" ? queue.length - 1 : 0;
        set((s) => ({ index: prev, isPlaying: true, currentTime: 0, duration: 0, playNonce: s.playNonce + 1 }));
      },

      seek(time) {
        const a = getAudio();
        if (!a || !Number.isFinite(time)) return;
        const max = Number.isFinite(a.duration) ? a.duration : get().duration;
        a.currentTime = Math.max(0, Math.min(time, max || 0));
        set({ currentTime: a.currentTime });
      },
      seekBy(delta) {
        const a = getAudio();
        if (a) get().seek(a.currentTime + delta);
      },

      setVolume(v) {
        const volume = Math.max(0, Math.min(1, v));
        set({ volume, muted: volume === 0 });
      },
      toggleMute() {
        const { muted, volume } = get();
        set({ muted: !muted, volume: muted && volume === 0 ? 0.5 : volume });
      },

      toggleShuffle() {
        const { shuffle, queue, index, originalQueue } = get();
        if (!queue.length) return set({ shuffle: !shuffle });
        const current = queue[index];
        if (!shuffle) {
          const upcoming = shuffleArray(queue.filter((_, i) => i !== index));
          set({ shuffle: true, originalQueue: queue, queue: [current, ...upcoming], index: 0 });
        } else {
          // Restore the original order (plus anything added while shuffled).
          const base = originalQueue || queue;
          const keys = new Set(base.map((q) => q.qkey));
          const restored = [...base.filter((q) => queue.some((x) => x.qkey === q.qkey)), ...queue.filter((q) => !keys.has(q.qkey))];
          set({ shuffle: false, originalQueue: null, queue: restored, index: Math.max(0, restored.findIndex((q) => q.qkey === current.qkey)) });
        }
      },

      cycleRepeat() {
        const order = { off: "all", all: "one", one: "off" };
        set({ repeat: order[get().repeat] });
      },

      /** Queue tracks right after the current one. */
      playNext(tracks) {
        const list = (Array.isArray(tracks) ? tracks : [tracks]).filter((t) => get().canPlay(t)).map(withKey);
        if (!list.length) return 0;
        const { queue, index } = get();
        if (index < 0) {
          get().playTracks(list, 0, { shuffle: false });
          return list.length;
        }
        const q = [...queue];
        q.splice(index + 1, 0, ...list);
        set({ queue: q, originalQueue: get().originalQueue ? [...get().originalQueue, ...list] : null });
        return list.length;
      },

      addToQueue(tracks) {
        const list = (Array.isArray(tracks) ? tracks : [tracks]).filter((t) => get().canPlay(t)).map(withKey);
        if (!list.length) return 0;
        const { queue, index } = get();
        if (index < 0) {
          set({ queue: [...queue, ...list], index: 0 });
          return list.length;
        }
        set({ queue: [...queue, ...list], originalQueue: get().originalQueue ? [...get().originalQueue, ...list] : null });
        return list.length;
      },

      removeFromQueue(qkey) {
        const { queue, index } = get();
        const i = queue.findIndex((q) => q.qkey === qkey);
        if (i < 0 || i === index) return;
        const q = queue.filter((_, j) => j !== i);
        set({ queue: q, index: i < index ? index - 1 : index, originalQueue: get().originalQueue?.filter((x) => x.qkey !== qkey) || null });
      },

      moveInQueue(qkey, toIndex) {
        const { queue, index } = get();
        const from = queue.findIndex((q) => q.qkey === qkey);
        if (from < 0 || toIndex < 0 || toIndex >= queue.length) return;
        const current = queue[index];
        const q = [...queue];
        const [item] = q.splice(from, 1);
        q.splice(toIndex, 0, item);
        set({ queue: q, index: q.indexOf(current) });
      },

      /** Clear upcoming tracks (keeps the current one). */
      clearUpcoming() {
        const { queue, index } = get();
        if (index < 0) return set({ queue: [], originalQueue: null });
        set({ queue: queue.slice(0, index + 1), originalQueue: null });
      },

      updateTrack(id, patch) {
        set((s) => ({ queue: s.queue.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
      },

      markUnavailable(id) {
        set((s) => ({ unavailable: { ...s.unavailable, [id]: true } }));
      },
    }),
    {
      name: "melody-player",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Persist the session, but never auto-play on reload.
      partialize: (s) => ({
        queue: s.queue.slice(0, 200),
        index: Math.min(s.index, 199),
        volume: s.volume,
        muted: s.muted,
        shuffle: s.shuffle,
        repeat: s.repeat,
        context: s.context,
      }),
    }
  )
);

export const useCurrentTrack = () => usePlayer((s) => s.queue[s.index] || null);
