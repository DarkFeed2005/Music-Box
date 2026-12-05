import type { Track } from "@/lib/types";
import { hashString } from "@/lib/format";

const PALETTE = [
  ["#3a2619", "#b07d2b"], ["#5b2b26", "#e4cfa6"], ["#2f3b33", "#d9b26a"],
  ["#2c3140", "#e4cfa6"], ["#4a3524", "#c98f5a"], ["#46312a", "#cfae7d"],
];

export default function Cover({ track, className = "" }: { track: Pick<Track, "id" | "title" | "thumb">; className?: string }) {
  if (track.thumb) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={track.thumb} alt="" loading="lazy" decoding="async" className={`object-cover ${className}`} />;
  }
  const [a, b] = PALETTE[hashString(track.id) % PALETTE.length];
  const gid = `g${hashString(track.id)}`;
  const initial = (track.title.trim()[0] ?? "♪").toUpperCase();
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${gid})`} />
      <text x="50" y="52" textAnchor="middle" dominantBaseline="central" fontSize="46" fill="#f7e8dc"
        style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>
        {initial}
      </text>
    </svg>
  );
}
