"use client";
import { usePlayback, engine } from "@/lib/playback";
import { useLibrary } from "@/lib/store";
import { fmtTime } from "@/lib/format";
import Slider from "./Slider";

export default function SeekBar({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const time = usePlayback((s) => s.time);
  const duration = usePlayback((s) => s.duration);
  const has = useLibrary((s) => !!s.currentId);
  const text = tone === "dark" ? "text-muted" : "text-cream/70";
  return (
    <div className={has ? "" : "opacity-50"}>
      <Slider
        label="Seek" tone={tone} value={time} max={duration} step={0.5}
        valueText={`${fmtTime(time)} of ${fmtTime(duration)}`}
        onChange={(v) => has && engine.seek(v)}
      />
      <div className={`-mt-1 flex justify-between text-xs tabular-nums ${text}`}>
        <span>{fmtTime(time)}</span>
        <span>{fmtTime(duration)}</span>
      </div>
    </div>
  );
}
