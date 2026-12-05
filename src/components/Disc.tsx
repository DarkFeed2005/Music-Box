import type { Track } from "@/lib/types";
import Cover from "./Cover";
import Icon from "./Icon";

/** The one memorable object: a record that spins while playing, with a brass tonearm. */
export default function Disc({ track, playing, className = "" }: { track?: Track; playing: boolean; className?: string }) {
  return (
    <div className={`relative aspect-square ${className}`}>
      <div
        className="disc-spin absolute inset-[3%] rounded-full ring-4 ring-brass-soft shadow-[0_24px_44px_-20px_rgba(58,38,25,.75)]"
        style={{
          animationPlayState: playing ? "running" : "paused",
          background: "repeating-radial-gradient(circle at 50% 50%, #2a1a10 0 2px, #3a2619 2px 4px)",
        }}
      >
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              "conic-gradient(from 20deg, transparent 0 18%, rgba(255,240,220,.16) 24%, transparent 30% 68%, rgba(255,240,220,.16) 74%, transparent 80%)",
          }}
        />
        <div className="absolute inset-[30%] overflow-hidden rounded-full bg-cream ring-4 ring-[#2a1a10]">
          {track ? (
            <Cover track={track} className="size-full" />
          ) : (
            <div className="grid size-full place-items-center text-brass"><Icon name="music" className="size-1/2" /></div>
          )}
        </div>
        <div className="absolute left-1/2 top-1/2 size-[5%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cream ring-2 ring-[#2a1a10]" />
      </div>
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
        <g style={{ transformOrigin: "88px 12px", transform: `rotate(${playing ? 6 : -40}deg)`, transition: "transform 900ms cubic-bezier(.3,.7,.2,1)" }}>
          <line x1="88" y1="12" x2="66" y2="56" stroke="#e4cfa6" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="61.5" y="52.5" width="9" height="5" rx="1.5" transform="rotate(-27 66 55)" fill="#3a2619" />
          <circle cx="88" cy="12" r="6" fill="#b07d2b" />
          <circle cx="88" cy="12" r="2.4" fill="#3a2619" />
        </g>
      </svg>
    </div>
  );
}
