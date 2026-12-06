"use client";
import { useCurrentTrack } from "@/lib/store";

/** Soft warm light behind the glass, tinted by the current song's artwork. */
export default function Ambient() {
  const thumb = useCurrentTrack()?.thumb;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="ambient-blob" style={{ left: "-18vmax", top: "-14vmax", width: "62vmax", height: "62vmax", background: "radial-gradient(circle, #ecc98a 0%, transparent 62%)" }} />
      <div className="ambient-blob ambient-b" style={{ right: "-22vmax", top: "18vh", width: "58vmax", height: "58vmax", background: "radial-gradient(circle, #efb7a2 0%, transparent 62%)" }} />
      <div className="ambient-blob ambient-c" style={{ left: "10vw", bottom: "-26vmax", width: "66vmax", height: "66vmax", background: "radial-gradient(circle, #f9dcae 0%, transparent 62%)" }} />
      {thumb && <div key={thumb} className="ambient-art absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${thumb})` }} />}
    </div>
  );
}
