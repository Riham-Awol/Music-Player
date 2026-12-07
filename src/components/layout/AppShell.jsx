"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import TopBar from "@/components/layout/TopBar";
import MobileNav from "@/components/layout/MobileNav";
import AuthPrompt from "@/components/layout/AuthPrompt";
import KeyboardShortcuts from "@/components/layout/KeyboardShortcuts";
import AudioEngine from "@/components/player/AudioEngine";
import PlayerBar from "@/components/player/PlayerBar";
import MiniPlayer from "@/components/player/MiniPlayer";
import NowPlaying from "@/components/player/NowPlaying";
import RightPanel from "@/components/player/RightPanel";
import PlaylistPicker from "@/components/music/PlaylistPicker";
import Toaster from "@/components/ui/Toaster";
import { useCurrentTrack } from "@/store/player";

export default function AppShell({ children }) {
  const mainRef = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const hasTrack = !!useCurrentTrack();

  // Reset scroll on navigation (the main pane scrolls, not the window).
  useEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex h-dvh flex-col bg-black">
      <a href="#main" className="sr-only z-[100] rounded bg-white px-3 py-2 text-black focus:not-sr-only focus:fixed focus:left-2 focus:top-2">
        Skip to content
      </a>
      <div className="flex min-h-0 flex-1 gap-2 md:p-2 md:pb-0">
        <Sidebar />
        <main
          id="main"
          ref={mainRef}
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 8)}
          className={`relative min-w-0 flex-1 overflow-y-auto bg-bg md:rounded-lg ${hasTrack ? "pb-36" : "pb-20"} md:pb-0`}
        >
          <TopBar scrolled={scrolled} />
          <div className="px-4 pb-10 md:px-6">{children}</div>
        </main>
        <RightPanel />
      </div>
      <PlayerBar />
      <MiniPlayer />
      <MobileNav />
      <NowPlaying />
      <AudioEngine />
      <KeyboardShortcuts />
      <PlaylistPicker />
      <AuthPrompt />
      <Toaster />
    </div>
  );
}
