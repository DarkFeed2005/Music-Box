"use client";
import { useLibrary } from "@/lib/store";
import { usePlayback, engine } from "@/lib/playback";
import Icon from "./Icon";

export default function Transport({ tone = "dark", large = false }: { tone?: "dark" | "light"; large?: boolean }) {
  const shuffle = useLibrary((s) => s.shuffle);
  const repeat = useLibrary((s) => s.repeat);
  const toggleShuffle = useLibrary((s) => s.toggleShuffle);
  const cycleRepeat = useLibrary((s) => s.cycleRepeat);
  const next = useLibrary((s) => s.next);
  const canPlay = useLibrary((s) => !!s.currentId || s.tracks.length > 0);
  const playing = usePlayback((s) => s.playing);
  const loading = usePlayback((s) => s.loading);

  const light = tone === "light";
  const ghost = light ? "!text-cream hover:!bg-cream/15" : "";
  const on = (active: boolean) => (active ? (light ? "!bg-cream/20" : "!bg-brass-soft") : "");
  const big = large ? "size-20" : "size-16";

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-3">
      <button type="button" className={`icon-btn ${ghost} ${on(shuffle)}`} onClick={toggleShuffle} aria-pressed={shuffle} aria-label="Shuffle">
        <Icon name="shuffle" />
      </button>
      <button type="button" className={`icon-btn size-12 ${ghost}`} onClick={() => engine.skipPrev()} disabled={!canPlay} aria-label="Previous song">
        <Icon name="prev" className="size-6" />
      </button>
      <button
        type="button" onClick={() => engine.toggle()} disabled={!canPlay} aria-label={playing ? "Pause" : "Play"}
        className={`${big} grid shrink-0 place-items-center rounded-full shadow-lg transition-transform active:scale-95 disabled:opacity-40 ${
          light ? "bg-cream text-walnut" : "bg-walnut text-cream"
        }`}
      >
        {loading && !playing ? (
          <span className="size-6 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          <Icon name={playing ? "pause" : "play"} className="size-8" />
        )}
      </button>
      <button type="button" className={`icon-btn size-12 ${ghost}`} onClick={() => next()} disabled={!canPlay} aria-label="Next song">
        <Icon name="next" className="size-6" />
      </button>
      <button type="button" className={`icon-btn ${ghost} ${on(repeat !== "off")}`} onClick={cycleRepeat}
        aria-label={`Repeat: ${repeat === "off" ? "off" : repeat === "all" ? "all songs" : "this song"}`}>
        <Icon name={repeat === "one" ? "repeatOne" : "repeat"} />
      </button>
    </div>
  );
}
