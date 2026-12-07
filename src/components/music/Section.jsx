"use client";
import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Titled horizontal shelf with scroll arrows (desktop) and swipe (touch). */
export default function Section({ title, subtitle, href, hrefLabel = "Show all", children, scroller = true, action }) {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <section className="mb-10" aria-label={title}>
      <div className="mb-3 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-bold tracking-tight md:text-2xl">{href ? <Link href={href} className="hover:underline">{title}</Link> : title}</h2>
          {subtitle && <p className="mt-0.5 truncate text-sm text-muted">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {action}
          {href && (
            <Link href={href} className="mr-2 text-sm font-semibold text-muted hover:text-white hover:underline">
              {hrefLabel}
            </Link>
          )}
          {scroller && (
            <div className="hidden gap-1 md:flex">
              <button onClick={() => scroll(-1)} aria-label={`Scroll ${title} left`} className="rounded-full bg-white/5 p-1.5 text-muted hover:bg-white/10 hover:text-white">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button onClick={() => scroll(1)} aria-label={`Scroll ${title} right`} className="rounded-full bg-white/5 p-1.5 text-muted hover:bg-white/10 hover:text-white">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
      {scroller ? (
        <div ref={ref} className="no-scrollbar -mx-3 flex snap-x snap-mandatory gap-1 overflow-x-auto scroll-smooth px-1 pb-2">
          {children}
        </div>
      ) : (
        children
      )}
    </section>
  );
}

export function ShelfItem({ children, wide = false }) {
  return <div className={`${wide ? "w-[260px] sm:w-[300px]" : "w-[160px] sm:w-[190px]"} shrink-0 snap-start`}>{children}</div>;
}
