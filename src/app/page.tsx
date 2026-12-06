"use client";
import { useMemo } from "react";
import Link from "next/link";
import { useLibrary } from "@/lib/store";
import type { Track } from "@/lib/types";
import PlayerCard from "@/components/PlayerCard";
import AddMedia from "@/components/AddMedia";
import TrackCollection from "@/components/TrackCollection";

export default function Home() {
  const tracks = useLibrary((s) => s.tracks);
  const recentIds = useLibrary((s) => s.recent);
  const recent = useMemo(
    () => recentIds.map((id) => tracks.find((t) => t.id === id)).filter((t): t is Track => !!t).slice(0, 6),
    [recentIds, tracks]
  );

  return (
    <>
      <div className="mb-5 max-w-2xl sm:mb-8">
        <p className="text-sm text-muted">Play. Relax. Enjoy.</p>
        <h1 className="mt-1 font-display text-4xl font-semibold leading-[1.05] sm:text-6xl">My Music Box</h1>
        <p className="mt-3 hidden text-lg text-muted sm:block">Your own songs and YouTube links, together in one quiet place.</p>
      </div>

      <div className="grid items-start gap-6 sm:gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <PlayerCard />
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="add-h" className="panel p-5 sm:p-6">
            <h2 id="add-h" className="mb-4 font-display text-2xl font-semibold">Add music</h2>
            <AddMedia />
          </section>

          <section aria-labelledby="recent-h">
            <div className="mb-2 flex items-baseline justify-between px-2">
              <h2 id="recent-h" className="font-display text-2xl font-semibold">Recent</h2>
              {tracks.length > 0 && <Link href="/library" className="inline-block py-2 text-sm font-medium underline-offset-4 hover:underline">See your library</Link>}
            </div>
            <TrackCollection tracks={recent} view="list" empty="Songs you play will show up here." />
          </section>
        </div>
      </div>
    </>
  );
}
