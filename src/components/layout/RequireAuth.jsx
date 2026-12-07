"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Lock } from "lucide-react";
import { TrackListSkeleton } from "@/components/ui/Skeleton";

/** Renders children for signed-in users; a sign-in call-to-action otherwise. */
export default function RequireAuth({ children, title = "Sign in to see your library", message }) {
  const { status } = useSession();
  const pathname = usePathname();
  if (status === "loading") return <TrackListSkeleton count={6} />;
  if (status === "unauthenticated")
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-2">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-muted">{message || "Playlists, favorites and listening history are saved to your account so they follow you across devices."}</p>
        <div className="mt-6 flex gap-3">
          <Link href={`/signup?next=${encodeURIComponent(pathname)}`} className="rounded-full bg-accent px-5 py-2.5 font-semibold hover:bg-accent-soft">Sign up free</Link>
          <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="rounded-full border border-white/25 px-5 py-2.5 font-semibold hover:border-white">Log in</Link>
        </div>
      </div>
    );
  return children;
}
