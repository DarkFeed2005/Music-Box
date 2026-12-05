"use client";
import { usePathname } from "next/navigation";
import { useCurrentTrack, useLibrary } from "@/lib/store";
import { usePlayback, engine } from "@/lib/playback";
import Cover from "./Cover";
import Icon from "./Icon";

export default function MiniPlayer() {
  const path = usePathname();
  const track = useCurrentTrack();
  const playing = usePlayback((s) => s.playing);
  const pct = usePlayback((s) => (s.duration ? (s.time / s.duration) * 100 : 0));
  const setPB = usePlayback((s) => s.set);
  const next = useLibrary((s) => s.next);
  if (!track || path === "/") return null;
  return (
    <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 overflow-hidden rounded-3xl border border-brass-soft bg-paper shadow-[0_18px_40px_-16px_rgba(58,38,25,.55)] md:inset-x-auto md:bottom-5 md:left-1/2 md:w-[34rem] md:-translate-x-1/2">
      <div className="h-0.5 bg-brass-soft"><div className="h-full bg-walnut" style={{ width: `${pct}%` }} /></div>
      <div className="flex items-center gap-3 p-2 pr-3">
        <button type="button" onClick={() => setPB({ fullscreen: true })} aria-label="Open full screen player" className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <Cover track={track} className="size-11 shrink-0 rounded-xl" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{track.title}</span>
            <span className="block truncate text-xs text-muted">{track.artist ?? (track.kind === "youtube" ? "YouTube" : "Your file")}</span>
          </span>
        </button>
        <button type="button" className="grid size-11 place-items-center rounded-full bg-walnut text-cream" onClick={() => engine.toggle()} aria-label={playing ? "Pause" : "Play"}>
          <Icon name={playing ? "pause" : "play"} className="size-5" />
        </button>
        <button type="button" className="icon-btn" onClick={() => next()} aria-label="Next song"><Icon name="next" /></button>
      </div>
    </div>
  );
}
