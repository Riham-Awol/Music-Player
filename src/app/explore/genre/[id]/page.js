import { cache } from "react";
import { notFound } from "next/navigation";
import GenreView from "@/components/views/GenreView";
import { getGenreDetails } from "@/services/music-search.service";

const load = cache(async (id) => (/^\d{1,6}$/.test(id) && id !== "0" ? getGenreDetails(Number(id)) : null));

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const d = await load(id);
    return d ? { title: `${d.genre.name} music`, description: `Top ${d.genre.name} tracks, artists, albums and new releases.` } : { title: "Genre not found" };
  } catch {
    return { title: "Genre" };
  }
}

export default async function GenrePage({ params }) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  return <GenreView {...data} />;
}
