"use client";
import { useCurrentTrack, useLibrary } from "@/lib/store";
import { usePlayback } from "@/lib/playback";
import { useUI } from "@/lib/ui";
import { shareTrack } from "@/lib/share";
import Disc from "./Disc";
import Icon from "./Icon";
import SeekBar from "./SeekBar";
import Transport from "./Transport";
import VolumeControl from "./VolumeControl";
import TrackMenu from "./TrackMenu";

export default function PlayerCard() {
  const track = useCurrentTrack();
  const playing = usePlayback((s) => s.playing);
  const setPB = usePlayback((s) => s.set);
  const toggleFav = useLibrary((s) => s.toggleFav);
  const openDialog = useUI((s) => s.open);

  return (
    <section aria-label="Player" className="panel p-6 sm:p-8">
      <div className="mx-auto w-full max-w-[19rem]">
        <Disc track={track} playing={playing} />
      </div>

      <div className="mt-6 min-h-[4.5rem] text-center" aria-live="polite">
        <h2 className="line-clamp-2 font-display text-3xl font-semibold leading-tight">
          {track ? track.title : "Your box is quiet"}
        </h2>
        <p className="mt-1 truncate text-sm text-muted">
          {track ? (track.artist ?? (track.kind === "youtube" ? "YouTube" : "Your file")) : "Add a file or paste a YouTube link."}
        </p>
      </div>

      <div className="mt-3"><SeekBar /></div>
      <div className="mt-2"><Transport /></div>

      <div className="mt-4 flex items-center justify-center gap-1 border-t border-brass-soft/70 pt-4">
        <button type="button" disabled={!track} className={`btn btn-soft !px-3.5 ${track?.favourite ? "!text-rose" : ""}`}
          onClick={() => track && toggleFav(track.id)} aria-pressed={!!track?.favourite}>
          <Icon name="heart" className="size-4" fill={!!track?.favourite} /> Favourite
        </button>
        <button type="button" disabled={!track} className="btn btn-soft !px-3.5" onClick={() => track && openDialog({ type: "addToPlaylist", trackId: track.id })}>
          <Icon name="listPlus" className="size-4" /> Playlist
        </button>
        <button type="button" disabled={!track} className="btn btn-soft !px-3.5" onClick={() => track && void shareTrack(track)}>
          <Icon name="share" className="size-4" /> Share
        </button>
        {track && <TrackMenu track={track} up withVideo />}
        <button type="button" disabled={!track} className="icon-btn hidden sm:grid" aria-label="Full screen player" onClick={() => setPB({ fullscreen: true })}>
          <Icon name="expand" />
        </button>
      </div>

      <div className="mt-3"><VolumeControl /></div>
    </section>
  );
}
