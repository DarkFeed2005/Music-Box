"use client";
import { useEffect, useState } from "react";
import Disc from "./Disc";
import Watermark from "./Watermark";

/**
 * Opening scene: the record spins up, the needle drops, a thin line fills.
 * `leaving` fades it out; the parent unmounts it afterwards.
 */
export default function Preloader({ leaving }: { leaving: boolean }) {
  const [needleDown, setNeedleDown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setNeedleDown(true), 250);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      role="status" aria-live="polite" aria-label="Loading My Music Box"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-7 bg-cream px-6 transition-opacity duration-500 ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{ background: "radial-gradient(700px 480px at 20% 15%, #f3d9a9 0%, transparent 60%), radial-gradient(600px 460px at 85% 80%, #efb7a2 0%, transparent 60%), #f7e8dc" }}
    >
      <Disc playing={needleDown} className="w-[min(58vw,15rem)]" />
      <div className="text-center">
        <p className="font-display text-4xl font-semibold leading-none">My Music Box</p>
        <p className="mt-2 text-sm text-muted">Setting the needle</p>
      </div>
      <div className="h-0.5 w-40 overflow-hidden rounded-full bg-brass-soft" aria-hidden="true">
        <div className="preload-bar h-full rounded-full bg-walnut" />
      </div>
      <Watermark className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))]" />
    </div>
  );
}
