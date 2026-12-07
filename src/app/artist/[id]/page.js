import { cache } from "react";
import { notFound } from "next/navigation";
import ArtistView from "@/components/views/ArtistView";
import { getArtistDetails } from "@/services/music-search.service";
import { isValidId } from "@/lib/ids";

const load = cache(async (id) => (isValidId(id) ? getArtistDetails(id) : null));

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const data = await load(id);
    if (!data) return { title: "Artist not found" };
    const { artist, topTracks } = data;
    const description = `Listen to ${artist.name}${topTracks[0] ? ` — popular songs like “${topTracks[0].title}”` : ""}, albums and related artists on Melody.`;
    return {
      title: artist.name,
      description,
      openGraph: { title: artist.name, description, type: "profile", images: artist.picture ? [artist.picture] : [] },
    };
  } catch {
    return { title: "Artist" };
  }
}

export default async function ArtistPage({ params }) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "MusicGroup",
            name: data.artist.name,
            image: data.artist.picture || undefined,
            track: data.topTracks.slice(0, 5).map((t) => ({ "@type": "MusicRecording", name: t.title, duration: `PT${t.duration}S` })),
          }).replace(/</g, "\\u003c"),
        }}
      />
      <ArtistView {...data} />
    </>
  );
}
