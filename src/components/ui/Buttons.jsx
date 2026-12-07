"use client";
import { Play, Pause, Loader2 } from "lucide-react";

export function PlayButton({ playing = false, loading = false, onClick, size = "md", label, className = "", disabled }) {
  const sizes = { sm: "h-9 w-9", md: "h-12 w-12", lg: "h-14 w-14" };
  const icon = { sm: "h-4 w-4", md: "h-5 w-5", lg: "h-6 w-6" }[size];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label || (playing ? "Pause" : "Play")}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-accent/30 transition hover:scale-105 hover:bg-accent-soft active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 ${sizes[size]} ${className}`}
    >
      {loading ? (
        <Loader2 className={`${icon} animate-spin`} aria-hidden />
      ) : playing ? (
        <Pause className={`${icon} fill-current`} aria-hidden />
      ) : (
        <Play className={`${icon} translate-x-[1px] fill-current`} aria-hidden />
      )}
    </button>
  );
}

export function IconButton({ label, children, className = "", active = false, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center rounded-full p-2 transition hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-transparent ${active ? "text-accent" : "text-muted hover:text-white"} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Button({ variant = "primary", className = "", children, ...props }) {
  const v = {
    primary: "bg-accent text-white hover:bg-accent-soft",
    white: "bg-white text-black hover:bg-white/90",
    outline: "border border-white/25 text-white hover:border-white",
    ghost: "text-muted hover:text-white hover:bg-white/10",
    danger: "bg-red-500/90 text-white hover:bg-red-500",
  }[variant];
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Equalizer({ playing = true, className = "" }) {
  return (
    <span className={`inline-flex h-3.5 items-end gap-[2px] ${className}`} aria-label="Now playing" role="img">
      {[0, 0.2, 0.4].map((d) => (
        <span
          key={d}
          className={`w-[3px] origin-bottom rounded-sm bg-accent ${playing ? "animate-eq" : ""}`}
          style={{ height: "100%", animationDelay: `${d}s`, transform: playing ? undefined : "scaleY(0.35)" }}
        />
      ))}
    </span>
  );
}
