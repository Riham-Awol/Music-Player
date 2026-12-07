import { cache } from "react";
import { notFound } from "next/navigation";
import PublicPlaylistView from "@/components/views/PublicPlaylistView";
import { getPlaylist } from "@/services/music-search.service";
import { parseId } from "@/lib/ids";

const load = cache(async (id) => (parseId(id)?.provider === "deezer" ? getPlaylist(id) : null));

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const p = await load(id);
    if (!p) return { title: "Playlist not found" };
    return { title: p.title, description: p.description || `${p.trackCount} songs${p.creator ? ` curated by ${p.creator}` : ""}.`, openGraph: { images: p.cover ? [p.cover] : [] } };
  } catch {
    return { title: "Playlist" };
  }
}

export default async function PublicPlaylistPage({ params }) {
  const { id } = await params;
  const playlist = await load(id);
  if (!playlist) notFound();
  return <PublicPlaylistView playlist={playlist} />;
}
