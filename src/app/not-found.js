import Link from "next/link";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-24 text-center">
      <p className="text-7xl font-extrabold text-accent">404</p>
      <h1 className="mt-4 text-2xl font-bold">We couldn&apos;t find that</h1>
      <p className="mt-2 text-muted">The page, artist or album you&apos;re looking for doesn&apos;t exist or is no longer available.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="rounded-full bg-white px-5 py-2.5 font-semibold text-black hover:scale-105">Home</Link>
        <Link href="/search" className="rounded-full border border-white/25 px-5 py-2.5 font-semibold hover:border-white">Search</Link>
      </div>
    </div>
  );
}
