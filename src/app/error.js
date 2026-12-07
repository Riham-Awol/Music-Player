"use client";
import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center py-24 text-center">
      <AlertTriangle className="mb-4 h-12 w-12 text-amber-400" />
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-muted">A music provider may be temporarily unavailable. Please try again in a moment.</p>
      <div className="mt-6 flex gap-3">
        <button onClick={() => reset()} className="rounded-full bg-white px-5 py-2.5 font-semibold text-black hover:scale-105">
          Try again
        </button>
        <Link href="/" className="rounded-full border border-white/25 px-5 py-2.5 font-semibold hover:border-white">
          Go home
        </Link>
      </div>
    </div>
  );
}
