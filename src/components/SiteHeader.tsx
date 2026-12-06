"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLibrary } from "@/lib/store";
import { usePlayback } from "@/lib/playback";
import { useUI } from "@/lib/ui";
import Icon from "./Icon";

export const NAV = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/library", label: "Library", icon: "library" },
  { href: "/playlists", label: "Playlists", icon: "playlists" },
] as const;

export default function SiteHeader() {
  const path = usePathname();
  const hasTrack = useLibrary((s) => !!s.currentId);
  const setPB = usePlayback((s) => s.set);
  const openDialog = useUI((s) => s.open);
  return (
    <header className="sticky top-0 z-20 border-b border-brass-soft/60 bg-cream/80 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex min-h-11 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-wave.svg" alt="" className="size-9" />
          <span className="font-display text-2xl font-semibold leading-none">My Music Box</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => {
            const active = path === n.href;
            return (
              <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${active ? "bg-walnut text-cream" : "hover:bg-brass-soft/50"}`}>
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center">
          <button type="button" className="icon-btn" aria-label="Keyboard shortcuts" onClick={() => openDialog({ type: "shortcuts" })}>
            <Icon name="keyboard" />
          </button>
          <button type="button" className="icon-btn" aria-label="Full screen player" disabled={!hasTrack} onClick={() => setPB({ fullscreen: true })}>
            <Icon name="expand" />
          </button>
        </div>
      </div>
    </header>
  );
}
