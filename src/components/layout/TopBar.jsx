"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import useSWR from "swr";
import { ChevronLeft, ChevronRight, Search, User, LogOut, Settings, Keyboard } from "lucide-react";
import { Menu, MenuItem, MenuDivider, useMenu } from "@/components/ui/Menu";
import Artwork from "@/components/ui/Artwork";
import Logo from "@/components/layout/Logo";
import { fetcher } from "@/lib/fetcher";
import { useUI } from "@/store/ui";
import { useLibrary } from "@/store/library";

export function useMe() {
  const { status } = useSession();
  return useSWR(status === "authenticated" ? "/api/me" : null, fetcher);
}

export default function TopBar({ scrolled }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { data: me } = useMe();
  const menu = useMenu();
  const [q, setQ] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className={`sticky top-0 z-30 flex items-center gap-3 px-4 py-3 transition-colors md:px-6 ${scrolled ? "bg-bg/90 backdrop-blur-md" : "bg-transparent"}`}>
      <Logo className="md:hidden" />
      <div className="hidden gap-2 md:flex">
        <button onClick={() => router.back()} aria-label="Go back" className="rounded-full bg-black/50 p-1.5 text-muted hover:text-white">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button onClick={() => router.forward()} aria-label="Go forward" className="rounded-full bg-black/50 p-1.5 text-muted hover:text-white">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {pathname !== "/search" && (
        <form onSubmit={submit} role="search" className="hidden max-w-md flex-1 md:block">
          <label className="group flex items-center gap-2 rounded-full bg-white/[0.08] px-4 py-2 ring-white/30 transition focus-within:bg-white/[0.12] focus-within:ring-2 hover:bg-white/[0.12]">
            <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden />
            <span className="sr-only">Search music</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="What do you want to listen to?"
              className="w-full bg-transparent text-sm outline-none placeholder:text-subtle"
            />
          </label>
        </form>
      )}

      <div className="ml-auto flex items-center gap-2">
        {status === "unauthenticated" && (
          <>
            <Link href="/signup" className="hidden px-3 py-2 text-sm font-semibold text-white/80 drop-shadow hover:text-white sm:inline">
              Sign up
            </Link>
            <Link href="/login" className="rounded-full bg-white px-5 py-2 text-sm font-bold text-black transition hover:scale-105">
              Log in
            </Link>
          </>
        )}
        {status === "authenticated" && (
          <>
            <button
              onClick={menu.open}
              aria-label="Account menu"
              aria-haspopup="menu"
              aria-expanded={!!menu.anchor}
              className="rounded-full bg-black/50 p-1 transition hover:scale-105"
            >
              {me?.user?.avatar ? (
                <Artwork src={me.user.avatar} alt={session.user.name} kind="artist" className="h-8 w-8" />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-sm font-bold uppercase">
                  {session.user.name?.[0] || <User className="h-4 w-4" />}
                </span>
              )}
            </button>
            <Menu anchor={menu.anchor} onClose={menu.close} width={220} label="Account">
              <div className="px-3 py-2">
                <div className="truncate text-sm font-semibold">{session.user.name}</div>
                <div className="truncate text-xs text-muted">{session.user.email}</div>
              </div>
              <MenuDivider />
              <MenuItem icon={Settings} onClick={() => { menu.close(); router.push("/profile"); }}>Profile & settings</MenuItem>
              <MenuItem icon={Keyboard} onClick={() => { menu.close(); useUI.getState().setShortcuts(true); }}>Keyboard shortcuts</MenuItem>
              <MenuDivider />
              <MenuItem
                icon={LogOut}
                onClick={async () => {
                  menu.close();
                  useLibrary.getState().reset();
                  await signOut({ redirect: false });
                  router.push("/");
                  router.refresh();
                }}
              >
                Log out
              </MenuItem>
            </Menu>
          </>
        )}
      </div>
    </header>
  );
}
