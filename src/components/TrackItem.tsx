"use client";
import type { ReactNode } from "react";
import type { Track } from "@/lib/types";
import { useLibrary } from "@/lib/store";
import { usePlayback, engine } from "@/lib/playback";
import { fmtTime } from "@/lib/format";
import Cover from "./Cover";
import Icon from "./Icon";
import TrackMenu, { type MenuItem } from "./TrackMenu";

function Equalizer() {
  return (
    <span className="absolute inset-0 flex items-end justify-center gap-0.5 bg-walnut/55 pb-2" aria-hidden="true">
      {[0, 150, 300].map((d) => (
        <span key={d} className="eq-bar h-3.5 w-1 rounded-full bg-cream" style={{ animationDelay: `${d}ms` }} />
      ))}
    </span>
  );
}

export default function TrackItem({ track, queue, variant, extra, menuItems }: {
  track: Track; queue: string[]; variant: "list" | "grid"; extra?: ReactNode; menuItems?: MenuItem[];
}) {
  const active = useLibrary((s) => s.currentId === track.id);
  const play = useLibrary((s) => s.play);
  const toggleFav = useLibrary((s) => s.toggleFav);
  const playing = usePlayback((s) => s.playing) && active;

  const onPlay = () => (active ? engine.toggle() : play(track.id, queue));
  const sub = track.artist ?? (track.kind === "youtube" ? "YouTube" : "Your file");
  const heart = (
    <button type="button" className={`icon-btn ${track.favourite ? "!text-rose" : ""}`} onClick={() => toggleFav(track.id)}
      aria-pressed={track.favourite} aria-label={track.favourite ? `Remove ${track.title} from favourites` : `Add ${track.title} to favourites`}>
      <Icon name="heart" fill={track.favourite} />
    </button>
  );

  if (variant === "grid") {
    return (
      <li className={`group rounded-3xl border p-3 backdrop-blur-md transition-colors ${active ? "border-brass/70 bg-brass-soft/40" : "border-white/70 bg-white/45 hover:bg-white/70"}`}>
        <button type="button" onClick={onPlay} aria-current={active} className="block w-full text-left">
          <span className="relative block aspect-square overflow-hidden rounded-2xl">
            <Cover track={track} className="size-full" />
            {playing && <Equalizer />}
          </span>
          <span className="mt-3 block truncate font-medium">{track.title}</span>
          <span className="block truncate text-sm text-muted">{sub}</span>
        </button>
        <div className="mt-1 flex items-center justify-between">
          {heart}
          <TrackMenu track={track} extraItems={menuItems} />
        </div>
      </li>
    );
  }

  return (
    <li className={`flex items-center gap-2 rounded-2xl px-2 py-1.5 transition-colors ${active ? "bg-brass-soft/45" : "hover:bg-brass-soft/20"}`}>
      <button type="button" onClick={onPlay} aria-current={active} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="relative block size-12 shrink-0 overflow-hidden rounded-xl">
          <Cover track={track} className="size-full" />
          {playing && <Equalizer />}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium">{track.title}</span>
          <span className="block truncate text-sm text-muted">{sub}</span>
        </span>
      </button>
      <span className="hidden w-14 text-right text-sm tabular-nums text-muted sm:block">{track.duration ? fmtTime(track.duration) : ""}</span>
      {extra}
      {heart}
      <TrackMenu track={track} extraItems={menuItems} />
    </li>
  );
}
