"use client";
/**
 * Owns the single HTML5 <audio> element. Resolves fresh preview URLs,
 * recovers from expired URLs, skips unplayable tracks, records history and
 * wires up the Media Session API (OS media keys / lock screen).
 */
import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { usePlayer, registerAudio } from "@/store/player";
import { useLocalHistory } from "@/store/local-history";
import { toast } from "@/store/ui";
import { api } from "@/lib/fetcher";
import { trackPayload } from "@/lib/track";

// 0.05s of silence (8 kHz, 8-bit mono WAV) used to unlock audio on mobile.
const SILENT_WAV = "data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA";

async function freshTrack(id) {
  const { track } = await api(`/api/music/track/${encodeURIComponent(id)}`);
  return track;
}

export default function AudioEngine() {
  const audioRef = useRef(null);
  const loadRef = useRef({ key: null, retried: false, recorded: false, failures: 0 });
  const { status } = useSession();
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const playNonce = usePlayer((s) => s.playNonce);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);

  // Register element once, and "unlock" it on the first user gesture so
  // mobile browsers (iOS Safari) allow later programmatic playback.
  useEffect(() => {
    const a = audioRef.current;
    registerAudio(a);
    const unlock = () => {
      if (!a.src) {
        a.src = SILENT_WAV;
        a.play().then(() => a.pause()).catch(() => {}).finally(() => {
          if (a.src === SILENT_WAV) a.removeAttribute("src");
        });
      }
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };
    window.addEventListener("pointerdown", unlock, true);
    window.addEventListener("keydown", unlock, true);
    return () => {
      registerAudio(null);
      window.removeEventListener("pointerdown", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };
  }, []);

  // Volume / mute.
  useEffect(() => {
    const a = audioRef.current;
    a.volume = volume;
    a.muted = muted;
  }, [volume, muted]);

  // Load the current track whenever playNonce changes.
  useEffect(() => {
    const a = audioRef.current;
    const st = usePlayer.getState();
    const track = st.queue[st.index];
    if (!track) return;
    const key = `${track.qkey}:${playNonce}`;
    loadRef.current = { key, retried: false, recorded: false, failures: loadRef.current.failures };
    let cancelled = false;

    (async () => {
      let url = track.previewUrl;
      if (!url) {
        // Saved tracks don't persist signed preview URLs; resolve one now.
        usePlayer.setState({ buffering: true });
        try {
          const fresh = await freshTrack(track.id);
          if (cancelled) return;
          url = fresh?.previewUrl || null;
          if (url) usePlayer.getState().updateTrack(track.id, { previewUrl: url, hasPreview: true });
        } catch (e) {
          if (cancelled) return;
          if (e.status === 0) {
            usePlayer.setState({ buffering: false, isPlaying: false });
            toast(e.message, { type: "error" });
            return;
          }
        }
      }
      if (cancelled) return;
      if (!url) return failTrack(track, "No preview is available for this track.");
      loadRef.current.loading = true;
      a.src = url;
      a.load();
      if (usePlayer.getState().isPlaying) a.play().catch(onPlayRejected);
    })();

    return () => {
      cancelled = true;
    };
  }, [playNonce]);

  // Play / pause.
  useEffect(() => {
    const a = audioRef.current;
    if (!a.src) {
      // Restored session after reload: load lazily on first play.
      if (isPlaying && usePlayer.getState().index >= 0) usePlayer.setState((s) => ({ playNonce: s.playNonce + 1 }));
      return;
    }
    if (isPlaying && a.paused) a.play().catch(onPlayRejected);
    if (!isPlaying && !a.paused) a.pause();
  }, [isPlaying]);

  function onPlayRejected(err) {
    if (err?.name === "NotAllowedError") {
      // Autoplay policy: wait for a user gesture.
      usePlayer.setState({ isPlaying: false });
    } else if (err?.name !== "AbortError") {
      console.warn("play() failed", err);
    }
  }

  function failTrack(track, message) {
    const st = usePlayer.getState();
    loadRef.current.loading = false;
    st.markUnavailable(track.id);
    usePlayer.setState({ buffering: false });
    loadRef.current.failures += 1;
    toast(`${message} Skipping “${track.title}”.`, { type: "error" });
    // Avoid spinning through a whole queue of broken tracks.
    if (loadRef.current.failures >= 5) {
      loadRef.current.failures = 0;
      usePlayer.setState({ isPlaying: false });
      toast("Several tracks couldn't be played. Playback paused.", { type: "error" });
      return;
    }
    const { queue, index } = usePlayer.getState();
    if (index < queue.length - 1 || usePlayer.getState().repeat === "all") st.next();
    else usePlayer.setState({ isPlaying: false });
  }

  async function onError() {
    const a = audioRef.current;
    const st = usePlayer.getState();
    const track = st.queue[st.index];
    if (!track || !a.src) return;
    const key = loadRef.current.key;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      usePlayer.setState({ isPlaying: false, buffering: false });
      toast("You're offline. Playback paused.", { type: "error" });
      return;
    }
    // Signed preview URLs expire: fetch a fresh one once and retry.
    if (!loadRef.current.retried) {
      loadRef.current.retried = true;
      try {
        const fresh = await freshTrack(track.id);
        if (loadRef.current.key !== key) return;
        if (fresh?.previewUrl && fresh.previewUrl !== a.src) {
          usePlayer.getState().updateTrack(track.id, { previewUrl: fresh.previewUrl });
          const t = a.currentTime;
          a.src = fresh.previewUrl;
          a.load();
          if (t) a.currentTime = t;
          if (usePlayer.getState().isPlaying) a.play().catch(onPlayRejected);
          return;
        }
      } catch {
        /* fall through */
      }
    }
    if (loadRef.current.key === key) failTrack(track, "This preview couldn't be loaded.");
  }

  function onPlaying() {
    loadRef.current.loading = false;
    loadRef.current.failures = 0;
    usePlayer.setState({ buffering: false, isPlaying: true });
    if (!loadRef.current.recorded) {
      loadRef.current.recorded = true;
      const st = usePlayer.getState();
      const track = st.queue[st.index];
      if (!track) return;
      if (statusRef.current === "authenticated") {
        api("/api/history", { method: "POST", body: { track: trackPayload(track) } })
          .then(() => import("swr").then(({ mutate }) => mutate((k) => typeof k === "string" && k.startsWith("/api/history"))))
          .catch(() => {});
      } else {
        useLocalHistory.getState().record(track);
      }
    }
  }

  function onEnded() {
    const st = usePlayer.getState();
    if (st.repeat === "one") {
      const a = audioRef.current;
      a.currentTime = 0;
      a.play().catch(onPlayRejected);
      return;
    }
    st.next();
  }

  // Media Session (lock screen / hardware keys).
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const unsub = usePlayer.subscribe((s, prev) => {
      const t = s.queue[s.index];
      const pt = prev.queue[prev.index];
      if (t && t.qkey !== pt?.qkey) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: t.title,
          artist: t.artist?.name || "",
          album: t.album?.title || "",
          artwork: t.album?.cover ? [{ src: t.album.cover, sizes: "600x600" }] : [],
        });
      }
      if (s.isPlaying !== prev.isPlaying) navigator.mediaSession.playbackState = s.isPlaying ? "playing" : "paused";
    });
    const h = (action, fn) => {
      try {
        navigator.mediaSession.setActionHandler(action, fn);
      } catch {
        /* unsupported action */
      }
    };
    h("play", () => usePlayer.getState().play());
    h("pause", () => usePlayer.getState().pause());
    h("nexttrack", () => usePlayer.getState().next());
    h("previoustrack", () => usePlayer.getState().previous());
    h("seekto", (d) => usePlayer.getState().seek(d.seekTime));
    return unsub;
  }, []);

  return (
    <audio
      ref={audioRef}
      preload="auto"
      onTimeUpdate={(e) => usePlayer.setState({ currentTime: e.currentTarget.currentTime })}
      onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && usePlayer.setState({ duration: e.currentTarget.duration })}
      onWaiting={() => usePlayer.setState({ buffering: true })}
      onCanPlay={() => usePlayer.setState({ buffering: false })}
      onPlaying={onPlaying}
      onPause={() => {
        const a = audioRef.current;
        // Pauses not initiated by us (e.g. OS, headphones unplugged).
        if (!a.ended && !loadRef.current.loading && usePlayer.getState().isPlaying) usePlayer.setState({ isPlaying: false });
      }}
      onEnded={onEnded}
      onError={onError}
      hidden
    />
  );
}
