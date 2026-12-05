"use client";
import { useLibrary } from "@/lib/store";
import Icon from "./Icon";
import Slider from "./Slider";

export default function VolumeControl({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const volume = useLibrary((s) => s.volume);
  const muted = useLibrary((s) => s.muted);
  const setVolume = useLibrary((s) => s.setVolume);
  const toggleMute = useLibrary((s) => s.toggleMute);
  const shown = muted ? 0 : volume;
  const light = tone === "light";
  return (
    <div className={`flex items-center gap-2 ${light ? "text-cream" : "text-walnut"}`}>
      <button type="button" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? "Unmute" : "Mute"}
        className={`icon-btn ${light ? "!text-cream hover:!bg-cream/15" : ""}`}>
        <Icon name={shown === 0 ? "mute" : "volume"} />
      </button>
      <div className="flex-1">
        <Slider label="Volume" tone={tone} value={shown} max={1} step={0.01} valueText={`${Math.round(shown * 100)} percent`} onChange={setVolume} />
      </div>
      <span className={`w-10 text-right text-xs tabular-nums ${light ? "text-cream/70" : "text-muted"}`}>{Math.round(shown * 100)}%</span>
    </div>
  );
}
