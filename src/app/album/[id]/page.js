import { cache } from "react";
import { notFound } from "next/navigation";
import AlbumView from "@/components/views/AlbumView";
import { getAlbumDetails } from "@/services/music-search.service";
import { isValidId } from "@/lib/ids";
import { formatYear } from "@/lib/format";

const load = cache(async (id) => (isValidId(id) ? getAlbumDetails(id) : null));

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const data = await load(id);
    if (!data) return { title: "Album not found" };
    const { album } = data;
    const title = `${album.title} — ${album.artist?.name || "Unknown artist"}`;
    const description = `${album.type === "single" ? "Single" : "Album"} by ${album.artist?.name}${album.releaseDate ? ` (${formatYear(album.releaseDate)})` : ""} · ${album.tracks?.length || 0} songs. Listen to previews on Melody.`;
    return { title, description, openGraph: { title, description, type: "music.album", images: album.cover ? [album.cover] : [] } };
  } catch {
    return { title: "Album" };
  }
}

export default async function AlbumPage({ params }) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const { album } = data;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "MusicAlbum",
            name: album.title,
            byArtist: album.artist ? { "@type": "MusicGroup", name: album.artist.name } : undefined,
            image: album.cover || undefined,
            datePublished: album.releaseDate || undefined,
            numTracks: album.tracks?.length,
          }).replace(/</g, "\\u003c"),
        }}
      />
      <AlbumView {...data} />
    </>
  );
}
