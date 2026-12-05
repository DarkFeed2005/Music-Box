"use client";
import { useMemo, type ReactNode } from "react";
import type { Track, ViewMode } from "@/lib/types";
import TrackItem from "./TrackItem";

export default function TrackCollection({ tracks, view, empty, renderExtra }: {
  tracks: Track[]; view: ViewMode; empty: ReactNode; renderExtra?: (t: Track, index: number) => ReactNode;
}) {
  const queue = useMemo(() => tracks.map((t) => t.id), [tracks]);
  if (!tracks.length) return <div className="px-2 py-10 text-center text-muted">{empty}</div>;
  return (
    <ul className={view === "grid" ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" : "flex flex-col gap-0.5"}>
      {tracks.map((t, i) => (
        <TrackItem key={t.id} track={t} queue={queue} variant={view} extra={renderExtra?.(t, i)} />
      ))}
    </ul>
  );
}
