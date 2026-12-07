"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import Logo from "@/components/layout/Logo";
import Artwork from "@/components/ui/Artwork";
import { MAIN_NAV, LIBRARY_NAV, isActive } from "@/components/layout/nav";
import { useLibrary } from "@/store/library";
import { usePlayer } from "@/store/player";
import { Equalizer } from "@/components/ui/Buttons";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const playlists = useLibrary((s) => s.playlists);
  const status = useLibrary((s) => s.status);
  const ctx = usePlayer((s) => s.context);
  const isPlaying = usePlayer((s) => s.isPlaying);

  const newPlaylist = async () => {
    const p = await useLibrary.getState().createPlaylist({ name: `My Playlist #${playlists.length + 1}` });
    if (p) router.push(`/playlists/${p.id}`);
  };

  const link = (item) => {
    const active = isActive(pathname, item.href);
    const Icon = item.icon;
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={`flex items-center gap-4 rounded-md px-3 py-2 text-[15px] font-semibold transition ${active ? "bg-white/[0.08] text-white" : "text-muted hover:text-white"}`}
        >
          <Icon className={`h-5 w-5 ${active ? "text-accent" : ""}`} aria-hidden />
          {item.label}
        </Link>
      </li>
    );
  };

  return (
    <aside className="hidden h-full w-[248px] shrink-0 flex-col gap-2 bg-sidebar p-2 md:flex lg:w-[272px]" aria-label="Sidebar">
      <div className="rounded-lg px-3 pb-3 pt-4">
        <Logo />
      </div>
      <nav aria-label="Main">
        <ul className="space-y-0.5 px-1">{MAIN_NAV.map(link)}</ul>
      </nav>
      <div className="mx-3 my-2 h-px bg-white/10" />
      <nav aria-label="Library">
        <ul className="space-y-0.5 px-1">{LIBRARY_NAV.map(link)}</ul>
      </nav>
      <div className="mx-3 mt-3 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-subtle">Your playlists</span>
        <button onClick={newPlaylist} aria-label="Create playlist" title="Create playlist" className="rounded-full p-1 text-muted hover:bg-white/10 hover:text-white">
          <Plus className="h-4 w-4" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-1 pb-2">
        {status === "guest" ? (
          <div className="m-2 rounded-lg bg-card p-4">
            <p className="text-sm font-semibold">Create your first playlist</p>
            <p className="mt-1 text-xs text-muted">Sign in to save playlists, favorites and history.</p>
            <Link href="/login" className="mt-3 inline-block rounded-full bg-white px-4 py-1.5 text-xs font-bold text-black hover:scale-105">
              Log in
            </Link>
          </div>
        ) : playlists.length === 0 ? (
          <p className="px-3 py-2 text-xs text-subtle">No playlists yet.</p>
        ) : (
          <ul className="space-y-0.5">
            {playlists.map((p) => {
              const active = pathname === `/playlists/${p.id}`;
              const playing = ctx?.type === "user-playlist" && ctx.id === p.id;
              return (
                <li key={p.id}>
                  <Link href={`/playlists/${p.id}`} className={`flex items-center gap-3 rounded-md p-2 transition hover:bg-white/[0.06] ${active ? "bg-white/[0.08]" : ""}`}>
                    <Artwork src={p.coverImage || p.previewCovers?.[0]} alt={p.name} kind="playlist" className="h-10 w-10" iconSize="45%" />
                    <div className="min-w-0 flex-1">
                      <div className={`truncate text-sm font-medium ${playing ? "text-accent" : ""}`}>{p.name}</div>
                      <div className="truncate text-xs text-muted">Playlist · {p.trackCount} songs</div>
                    </div>
                    {playing && <Equalizer playing={isPlaying} />}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
