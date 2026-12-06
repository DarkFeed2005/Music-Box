"use client";
import { useEffect, useRef, useState } from "react";
import type { Track } from "@/lib/types";
import { useUI } from "@/lib/ui";
import { usePlayback } from "@/lib/playback";
import { shareTrack } from "@/lib/share";
import Icon, { type IconName } from "./Icon";

export interface MenuItem { icon: IconName; label: string; run: () => void; disabled?: boolean; danger?: boolean; mobileOnly?: boolean }

export default function TrackMenu({ track, up = false, withVideo = false, light = false, extraItems = [] }: {
  track: Track; up?: boolean; withVideo?: boolean; light?: boolean; extraItems?: MenuItem[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const openDialog = useUI((s) => s.open);
  const showVideo = usePlayback((s) => s.showVideo);
  const setPB = usePlayback((s) => s.set);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey, true); };
  }, [open]);

  const items: MenuItem[] = [
    ...extraItems,
    { icon: "listPlus", label: "Add to playlist", run: () => openDialog({ type: "addToPlaylist", trackId: track.id }) },
    { icon: "pencil", label: "Edit details", run: () => openDialog({ type: "renameTrack", trackId: track.id }) },
    { icon: "share", label: "Share", run: () => void shareTrack(track) },
  ];
  if (withVideo && track.kind === "youtube")
    items.push({ icon: "video", label: showVideo ? "Hide video" : "Show video", run: () => setPB({ showVideo: !showVideo }) });
  items.push({ icon: "trash", label: "Remove from box", danger: true, run: () => openDialog({ type: "removeTrack", trackId: track.id }) });

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`More options for ${track.title}`}
        onClick={() => setOpen((o) => !o)} className={`icon-btn ${light ? "!text-cream hover:!bg-cream/15" : ""}`}>
        <Icon name="more" />
      </button>
      {open && (
        <div role="menu" className={`absolute right-0 z-40 w-56 rounded-2xl border border-brass-soft bg-paper p-1.5 shadow-xl ${up ? "bottom-full mb-1" : "top-full mt-1"}`}>
          {items.map((it) => (
            <button key={it.label} role="menuitem" type="button" disabled={it.disabled}
              onClick={() => { setOpen(false); it.run(); }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-brass-soft/40 disabled:opacity-35 ${it.mobileOnly ? "sm:hidden " : ""}${it.danger ? "text-rose" : "text-walnut"}`}>
              <Icon name={it.icon} className="size-4" />
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
