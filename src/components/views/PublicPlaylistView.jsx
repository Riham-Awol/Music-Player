"use client";
import { ListMusic, Copy } from "lucide-react";
import CollectionHeader, { Dot } from "@/components/music/CollectionHeader";
import CollectionActions from "@/components/music/CollectionActions";
import TrackList from "@/components/music/TrackList";
import Attribution from "@/components/music/Attribution";
import { EmptyState } from "@/components/ui/States";
import { IconButton } from "@/components/ui/Buttons";
import { useLibrary } from "@/store/library";
import { formatNumber, formatTotalDuration, plural } from "@/lib/format";

export default function PublicPlaylistView({ playlist }) {
  const tracks = playlist.tracks || [];
  const context = { type: "playlist", id: playlist.id, title: playlist.title, href: `/explore/playlist/${playlist.id}` };
  return (
    <div>
      <CollectionHeader image={playlist.cover} title={playlist.title} label="Public playlist" kind="playlist" hue={200}>
        {playlist.description && <p className="mb-1 w-full text-white/70">{playlist.description}</p>}
        {playlist.creator && <span className="font-bold text-white">{playlist.creator}</span>}
        {playlist.fans ? (
          <>
            <Dot /> <span>{formatNumber(playlist.fans)} fans</span>
          </>
        ) : null}
        <Dot />
        <span>{plural(tracks.length, "song")}</span>
        {playlist.duration ? <span className="text-white/60">, {formatTotalDuration(playlist.duration)}</span> : null}
      </CollectionHeader>
      <CollectionActions tracks={tracks} context={context}>
        <IconButton
          label="Save a copy to your playlists"
          onClick={() => useLibrary.getState().createPlaylist({ name: playlist.title.slice(0, 100), description: playlist.creator ? `Copied from ${playlist.creator} on Deezer` : undefined, tracks })}
        >
          <Copy className="h-6 w-6" />
        </IconButton>
      </CollectionActions>
      {tracks.length ? (
        <TrackList tracks={tracks} context={context} />
      ) : (
        <EmptyState icon={ListMusic} title="This playlist is empty" />
      )}
      <Attribution provider="deezer" link={playlist.link} />
    </div>
  );
}
