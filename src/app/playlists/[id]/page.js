import UserPlaylistView from "@/components/views/UserPlaylistView";

export const metadata = { title: "Playlist", robots: { index: false } };

export default async function UserPlaylistPage({ params }) {
  const { id } = await params;
  return <UserPlaylistView id={id} />;
}
