"use client";
import { useEffect, useRef } from "react";
import { useCurrentTrack } from "@/lib/store";
import { usePlayback } from "@/lib/playback";
import Disc from "./Disc";
import SeekBar from "./SeekBar";
import Transport from "./Transport";
import VolumeControl from "./VolumeControl";
import Watermark from "./Watermark";

/** Immersive full screen player. Esc exits. */
export default function NowPlaying() {
  const open = usePlayback((s) => s.fullscreen);
  const playing = usePlayback((s) => s.playing);
  const setPB = usePlayback((s) => s.set);
  const track = useCurrentTrack();
  const exitRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      exitRef.current?.focus();
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onFs = () => { if (!document.fullscreenElement) setPB({ fullscreen: false }); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPB({ fullscreen: false }); };
    document.addEventListener("fullscreenchange", onFs);
    window.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("fullscreenchange", onFs); window.removeEventListener("keydown", onKey); };
  }, [open, setPB]);

  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Now playing"
      className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto bg-walnut p-6 text-cream">
      {track?.thumb && (
        <div aria-hidden className="absolute inset-0 scale-125 bg-cover bg-center opacity-25 blur-3xl" style={{ backgroundImage: `url(${track.thumb})` }} />
      )}
      <div className="glass-dark relative z-10 my-4 flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 rounded-[2rem] px-6 py-8">
        <Disc track={track} playing={playing} className="w-[min(72vw,46vh)]" />
        <div className="text-center">
          <h2 className="line-clamp-2 font-display text-4xl font-semibold leading-tight">{track?.title ?? "Your box is quiet"}</h2>
          <p className="mt-1 text-cream/70">{track?.artist ?? (track?.kind === "youtube" ? "YouTube" : "")}</p>
        </div>
        <div className="w-full"><SeekBar tone="light" /></div>
        <Transport tone="light" large />
        <div className="w-full"><VolumeControl tone="light" /></div>
      </div>
      <div className="relative z-10 flex flex-col items-center gap-2 pb-[env(safe-area-inset-bottom)]">
        <Watermark light />
        <div className="flex items-center gap-3 text-sm text-cream/70">
        <span className="hidden md:inline">Press Esc to exit</span>
        <button ref={exitRef} type="button" onClick={() => setPB({ fullscreen: false })} className="btn bg-cream/15 text-cream hover:bg-cream/25">Exit</button>
        </div>
      </div>
    </div>
  );
}
