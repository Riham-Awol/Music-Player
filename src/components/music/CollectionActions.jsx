"use client";
import { Shuffle, ListPlus, ListEnd } from "lucide-react";
import { PlayButton, IconButton } from "@/components/ui/Buttons";
import HeartButton from "@/components/ui/HeartButton";
import { usePlayer } from "@/store/player";
import { useLibrary } from "@/store/library";
import { useUI, toast } from "@/store/ui";

/** Play / shuffle / save / queue actions for an album, artist or playlist. */
export default function CollectionActions({ tracks = [], context, favoriteType, favoriteItem, children, followLabel }) {
  const isThis = usePlayer((s) => s.context?.type === context.type && s.context?.id === context.id);
  const isPlaying = usePlayer((s) => s.isPlaying);
  const playableCount = tracks.filter((t) => usePlayer.getState().canPlay(t)).length;
  const isFollowing = useLibrary((s) => (favoriteType === "artist" ? s.favorites.artists.has(favoriteItem?.id) : false));

  const play = () => {
    const st = usePlayer.getState();
    if (isThis) return st.togglePlay();
    if (!st.playTracks(tracks, 0, { context, shuffle: false })) toast("No previews are available here.", { type: "error" });
  };
  const shuffle = () => {
    if (!usePlayer.getState().playTracks(tracks, 0, { context, shuffle: true, randomStart: true })) toast("No previews are available here.", { type: "error" });
  };

  return (
    <div className="flex flex-wrap items-center gap-3 py-5">
      <PlayButton size="lg" playing={isThis && isPlaying} onClick={play} disabled={!playableCount} label={isThis && isPlaying ? "Pause" : `Play ${context.title}`} />
      <IconButton label="Shuffle play" onClick={shuffle} disabled={!playableCount} className="p-3">
        <Shuffle className="h-6 w-6" />
      </IconButton>
      {favoriteType === "artist" ? (
        <button
          onClick={() => useLibrary.getState().toggleFavorite("artist", favoriteItem)}
          aria-pressed={isFollowing}
          className={`rounded-full border px-4 py-1.5 text-sm font-bold transition hover:scale-[1.03] ${isFollowing ? "border-accent text-accent" : "border-white/30 hover:border-white"}`}
        >
          {isFollowing ? "Following" : followLabel || "Follow"}
        </button>
      ) : favoriteType ? (
        <HeartButton type={favoriteType} item={favoriteItem} size="h-7 w-7" />
      ) : null}
      {tracks.length > 0 && (
        <>
          <IconButton
            label="Add all to queue"
            disabled={!playableCount}
            onClick={() => {
              const n = usePlayer.getState().addToQueue(tracks);
              toast(n ? `Added ${n} songs to queue` : "Nothing playable to add");
            }}
          >
            <ListEnd className="h-6 w-6" />
          </IconButton>
          <IconButton
            label="Add all to playlist"
            onClick={() => useLibrary.getState().requireAuth("Sign in to add songs to playlists.") && useUI.getState().openPlaylistPicker(tracks)}
          >
            <ListPlus className="h-6 w-6" />
          </IconButton>
        </>
      )}
      {children}
      {tracks.length > 0 && playableCount < tracks.length && (
        <span className="text-xs text-subtle">
          {playableCount} of {tracks.length} tracks have previews
        </span>
      )}
    </div>
  );
}
