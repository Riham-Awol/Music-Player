"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MAIN_NAV, isActive } from "@/components/layout/nav";

export default function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-gradient-to-t from-black via-black/95 to-black/85 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-4">
        {MAIN_NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href) || (href === "/library" && /^\/(playlists|favorites|recent)/.test(pathname));
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${active ? "text-white" : "text-muted"}`}>
                <Icon className={`h-6 w-6 ${active ? "text-accent" : ""}`} aria-hidden />
                {label === "My Library" ? "Library" : label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
