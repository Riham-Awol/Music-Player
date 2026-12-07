"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePlayer } from "@/store/player";
import { useUI } from "@/store/ui";
import Modal from "@/components/ui/Modal";

export const SHORTCUTS = [
  ["Space / K", "Play / pause"],
  ["Shift + →", "Next track"],
  ["Shift + ←", "Previous track"],
  ["→ / ←", "Seek forward / back 5 s"],
  ["↑ / ↓", "Volume up / down"],
  ["M", "Mute / unmute"],
  ["S", "Toggle shuffle"],
  ["R", "Cycle repeat (off → all → one)"],
  ["Q", "Toggle queue panel"],
  ["L", "Show lyrics"],
  ["F", "Full-screen player"],
  ["/", "Focus search"],
  ["?", "Show this help"],
];

function isTyping(el) {
  if (!el) return false;
  const tag = el.tagName;
  return el.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/** Global keyboard shortcuts for the player (ignored while typing). */
export default function KeyboardShortcuts() {
  const open = useUI((s) => s.shortcuts);
  const router = useRouter();
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      // Let focused buttons/sliders handle their own keys.
      const role = e.target?.getAttribute?.("role");
      const onControl = e.target?.tagName === "BUTTON" || e.target?.tagName === "A" || role === "menuitem" || role === "row" || role === "tab";
      const p = usePlayer.getState();
      const ui = useUI.getState();
      switch (e.key) {
        case " ":
        case "k":
        case "K":
          if (e.key === " " && onControl) return;
          e.preventDefault();
          p.togglePlay();
          break;
        case "ArrowRight":
          e.preventDefault();
          if (e.shiftKey) p.next();
          else p.seekBy(5);
          break;
        case "ArrowLeft":
          e.preventDefault();
          if (e.shiftKey) p.previous();
          else p.seekBy(-5);
          break;
        case "ArrowUp":
          if (onControl) return;
          e.preventDefault();
          p.setVolume(p.volume + 0.05);
          break;
        case "ArrowDown":
          if (onControl) return;
          e.preventDefault();
          p.setVolume(p.volume - 0.05);
          break;
        case "m":
        case "M":
          p.toggleMute();
          break;
        case "s":
        case "S":
          p.toggleShuffle();
          break;
        case "r":
        case "R":
          p.cycleRepeat();
          break;
        case "q":
        case "Q":
          ui.toggleRightPanel();
          break;
        case "l":
        case "L":
          if (p.index >= 0) ui.openNowPlaying("lyrics");
          break;
        case "f":
        case "F":
          if (p.index < 0) break;
          if (ui.nowPlaying) ui.closeNowPlaying();
          else ui.openNowPlaying();
          break;
        case "/": {
          e.preventDefault();
          const input = document.querySelector('[role="search"] input, input[type="search"]');
          if (input) input.focus();
          else router.push("/search");
          break;
        }
        case "?":
          ui.setShortcuts(true);
          break;
        default:
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <Modal open={open} onClose={() => useUI.getState().setShortcuts(false)} title="Keyboard shortcuts">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
        {SHORTCUTS.map(([k, d]) => (
          <div key={k} className="contents">
            <dt>
              <kbd className="rounded bg-white/10 px-2 py-0.5 font-mono text-xs">{k}</kbd>
            </dt>
            <dd className="text-muted">{d}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
