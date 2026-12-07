"use client";
import { useRouter } from "next/navigation";
import { ListPlus, ListEnd, ListStart, Heart, User, Disc3, Trash2, ExternalLink, MoreHorizontal } from "lucide-react";
import { Menu, MenuItem, MenuDivider, useMenu } from "@/components/ui/Menu";
import { usePlayer } from "@/store/player";
import { useLibrary } from "@/store/library";
import { useUI, toast } from "@/store/ui";
import { providerLabel } from "@/lib/track";

export default function TrackMenu({ track, onRemove, removeLabel = "Remove from this playlist", className = "" }) {
  const menu = useMenu();
  const router = useRouter();
  const canPlay = usePlayer((s) => s.canPlay(track));
  const isFav = useLibrary((s) => s.favorites.tracks.has(track.id));
  const close = menu.close;

  const act = (fn) => () => {
    close();
    fn();
  };

  return (
    <>
      <button
        type="button"
        onClick={menu.open}
        aria-label={`More options for ${track.title}`}
        aria-haspopup="menu"
        aria-expanded={!!menu.anchor}
        className={`rounded-full p-1.5 text-muted transition hover:bg-white/10 hover:text-white ${className}`}
      >
        <MoreHorizontal className="h-5 w-5" aria-hidden />
      </button>
      <Menu anchor={menu.anchor} onClose={close} label={`Options for ${track.title}`}>
        <MenuItem
          icon={ListStart}
          disabled={!canPlay}
          onClick={act(() => usePlayer.getState().playNext(track) && toast("Playing next"))}
        >
          Play next
        </MenuItem>
        <MenuItem icon={ListEnd} disabled={!canPlay} onClick={act(() => usePlayer.getState().addToQueue(track) && toast("Added to queue"))}>
          Add to queue
        </MenuItem>
        <MenuItem icon={ListPlus} onClick={act(() => useLibrary.getState().requireAuth("Sign in to add songs to playlists.") && useUI.getState().openPlaylistPicker(track))}>
          Add to playlist
        </MenuItem>
        <MenuItem icon={Heart} onClick={act(() => useLibrary.getState().toggleFavorite("track", track))}>
          {isFav ? "Remove from Favorites" : "Save to Favorites"}
        </MenuItem>
        {onRemove && (
          <MenuItem icon={Trash2} danger onClick={act(onRemove)}>
            {removeLabel}
          </MenuItem>
        )}
        <MenuDivider />
        {track.artist?.id && (
          <MenuItem icon={User} onClick={act(() => router.push(`/artist/${track.artist.id}`))}>
            Go to artist
          </MenuItem>
        )}
        {track.album?.id && (
          <MenuItem icon={Disc3} onClick={act(() => router.push(`/album/${track.album.id}`))}>
            Go to album
          </MenuItem>
        )}
        {track.link && (
          <MenuItem icon={ExternalLink} href={track.link} onClick={close}>
            Open on {providerLabel(track.provider)}
          </MenuItem>
        )}
      </Menu>
    </>
  );
}
