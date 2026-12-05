"use client";
import { useEffect, useRef } from "react";
import { useCurrentTrack, useLibrary } from "@/lib/store";
import { usePlayback, engine } from "@/lib/playback";
import { loadBlob } from "@/lib/files";
import { loadYouTubeApi, type YTPlayer } from "@/lib/youtube";
import { toast } from "@/lib/toast";
import Icon from "./Icon";

/** Headless audio engine: one <audio> for files, one YouTube IFrame player for links. */
export default function Engine() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const ytRef = useRef<YTPlayer | null>(null);
  const ytReady = useRef(false);
  const pending = useRef<{ vid: string; autoplay: boolean } | null>(null);
  const kind = useRef<"file" | "youtube" | null>(null);
  const urlRef = useRef<string | null>(null);
  const token = useRef(0);

  const track = useCurrentTrack();
  const currentId = useLibrary((s) => s.currentId);
  const nonce = useLibrary((s) => s.nonce);
  const volume = useLibrary((s) => s.volume);
  const muted = useLibrary((s) => s.muted);
  const playing = usePlayback((s) => s.playing);
  const duration = usePlayback((s) => s.duration);
  const showVideo = usePlayback((s) => s.showVideo);
  const setPB = usePlayback((s) => s.set);

  const applyVolume = () => {
    const { volume: v, muted: m } = useLibrary.getState();
    if (audioRef.current) { audioRef.current.volume = v; audioRef.current.muted = m; }
    const yt = ytRef.current;
    if (yt && ytReady.current) {
      try { yt.setVolume(Math.round(v * 100)); if (m) yt.mute(); else yt.unMute(); } catch {}
    }
  };

  // ---- load the current track ----
  useEffect(() => {
    const my = ++token.current;
    const t = useLibrary.getState().tracks.find((x) => x.id === currentId);
    const autoplay = nonce > 0;
    setPB({ time: 0, duration: t?.duration ?? 0, playing: false, loading: !!t });

    audioRef.current?.pause();
    if (ytRef.current && ytReady.current) { try { ytRef.current.stopVideo(); } catch {} }
    if (urlRef.current) { URL.revokeObjectURL(urlRef.current); urlRef.current = null; }

    if (!t) {
      kind.current = null;
      audioRef.current?.removeAttribute("src");
      audioRef.current?.load();
      return;
    }
    kind.current = t.kind;

    if (t.kind === "file") {
      loadBlob(t.id).then((blob) => {
        if (my !== token.current) return;
        const a = audioRef.current;
        if (!a) return;
        if (!blob) {
          toast("This song's file is missing from the browser. Restore a backup or remove it.", "error");
          setPB({ loading: false });
          return;
        }
        urlRef.current = URL.createObjectURL(blob);
        a.src = urlRef.current;
        applyVolume();
        if (autoplay) a.play().catch(() => setPB({ loading: false }));
      });
    } else {
      loadYouTubeApi()
        .then((YT) => {
          if (my !== token.current) return;
          const vid = t.ytId!;
          if (ytRef.current) {
            if (!ytReady.current) { pending.current = { vid, autoplay }; return; }
            if (autoplay) ytRef.current.loadVideoById(vid); else ytRef.current.cueVideoById(vid);
            return;
          }
          const el = document.createElement("div");
          slotRef.current?.appendChild(el);
          ytRef.current = new YT.Player(el, {
            width: "100%", height: "100%", videoId: vid,
            playerVars: { autoplay: autoplay ? 1 : 0, playsinline: 1, rel: 0, modestbranding: 1 },
            events: {
              onReady: (e: { target: YTPlayer }) => {
                ytReady.current = true;
                applyVolume();
                if (kind.current !== "youtube") { e.target.stopVideo(); return; }
                const p = pending.current;
                pending.current = null;
                if (p) { if (p.autoplay) e.target.loadVideoById(p.vid); else e.target.cueVideoById(p.vid); }
              },
              onStateChange: (e: { data: number; target: YTPlayer }) => {
                if (kind.current !== "youtube") return;
                if (e.data === 1) setPB({ playing: true, loading: false });
                else if (e.data === 2) setPB({ playing: false });
                else if (e.data === 3) setPB({ loading: true });
                else if (e.data === 5) setPB({ loading: false, duration: e.target.getDuration() || 0 });
                else if (e.data === 0) { setPB({ playing: false }); useLibrary.getState().next(true); }
                if (e.data === 1 || e.data === 5) {
                  const cur = useLibrary.getState().tracks.find((x) => x.id === useLibrary.getState().currentId);
                  if (cur?.kind === "youtube" && cur.title.startsWith("YouTube video")) {
                    const d = e.target.getVideoData?.();
                    if (d?.title) useLibrary.getState().updateTrack(cur.id, { title: d.title, artist: d.author });
                  }
                }
              },
              onError: () => {
                toast("This video can't be played here. It may be private, removed, or not allow embedding.", "error");
                setPB({ playing: false, loading: false });
              },
            },
          });
        })
        .catch(() => {
          toast("Couldn't reach YouTube. Check your connection and try again.", "error");
          setPB({ loading: false });
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId, nonce]);

  useEffect(applyVolume, [volume, muted]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- YouTube progress polling ----
  useEffect(() => {
    if (!playing || track?.kind !== "youtube") return;
    const i = setInterval(() => {
      const yt = ytRef.current;
      if (!yt || !ytReady.current) return;
      try { setPB({ time: yt.getCurrentTime(), duration: yt.getDuration() || 0 }); } catch {}
    }, 250);
    return () => clearInterval(i);
  }, [playing, track?.kind, setPB]);

  // ---- remember durations once known ----
  useEffect(() => {
    if (track && !track.duration && duration > 0) useLibrary.getState().updateTrack(track.id, { duration });
  }, [duration, track]);

  // ---- imperative controls ----
  useEffect(() => {
    engine.play = () => {
      if (kind.current === "file") audioRef.current?.play().catch(() => {});
      else if (kind.current === "youtube" && ytReady.current) ytRef.current?.playVideo();
    };
    engine.pause = () => {
      if (kind.current === "file") audioRef.current?.pause();
      else if (kind.current === "youtube" && ytReady.current) ytRef.current?.pauseVideo();
    };
    engine.toggle = () => {
      const lib = useLibrary.getState();
      if (!lib.currentId) {
        const first = lib.tracks[0];
        if (first) lib.play(first.id, lib.tracks.map((t) => t.id));
        return;
      }
      if (usePlayback.getState().playing) engine.pause(); else engine.play();
    };
    engine.seek = (t: number) => {
      const d = usePlayback.getState().duration;
      const v = Math.max(0, d ? Math.min(t, d) : t);
      if (kind.current === "file" && audioRef.current) audioRef.current.currentTime = v;
      else if (kind.current === "youtube" && ytReady.current) ytRef.current?.seekTo(v, true);
      usePlayback.getState().set({ time: v });
    };
    engine.seekBy = (d: number) => engine.seek(usePlayback.getState().time + d);
    engine.skipPrev = () => {
      if (usePlayback.getState().time > 3) engine.seek(0);
      else useLibrary.getState().prevTrack();
    };
  }, []);

  // ---- lock screen / headphone controls ----
  useEffect(() => {
    if (!("mediaSession" in navigator) || !track) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist ?? "My Music Box",
      artwork: track.thumb
        ? [{ src: track.thumb, sizes: "320x180", type: "image/jpeg" }]
        : [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
    });
  }, [track]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const set = (a: MediaSessionAction, h: MediaSessionActionHandler) => { try { ms.setActionHandler(a, h); } catch {} };
    set("play", () => engine.play());
    set("pause", () => engine.pause());
    set("previoustrack", () => engine.skipPrev());
    set("nexttrack", () => useLibrary.getState().next());
    set("seekbackward", () => engine.seekBy(-10));
    set("seekforward", () => engine.seekBy(10));
    set("seekto", (d) => { if (d.seekTime != null) engine.seek(d.seekTime); });
  }, []);

  useEffect(() => {
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [playing]);

  const videoVisible = showVideo && track?.kind === "youtube";
  return (
    <>
      <audio
        ref={audioRef} preload="metadata"
        onPlay={() => setPB({ playing: true, loading: false })}
        onPause={() => setPB({ playing: false })}
        onWaiting={() => setPB({ loading: true })}
        onCanPlay={() => setPB({ loading: false })}
        onTimeUpdate={(e) => setPB({ time: e.currentTarget.currentTime })}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          setPB({ duration: isFinite(d) ? d : 0, loading: false });
        }}
        onEnded={() => useLibrary.getState().next(true)}
        onError={() => {
          if (audioRef.current?.getAttribute("src")) {
            toast("This file couldn't be played. Your browser may not support its format.", "error");
            setPB({ loading: false, playing: false });
          }
        }}
      />
      <div
        className={
          videoVisible
            ? "fixed bottom-36 right-4 z-40 aspect-video w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-brass-soft bg-black shadow-2xl md:bottom-28"
            : "pointer-events-none fixed -left-[9999px] top-0 aspect-video w-80"
        }
      >
        {videoVisible && (
          <button type="button" onClick={() => setPB({ showVideo: false })} aria-label="Hide video"
            className="absolute right-1.5 top-1.5 z-10 grid size-8 place-items-center rounded-full bg-walnut/80 text-cream">
            <Icon name="x" className="size-4" />
          </button>
        )}
        <div id="yt-slot" ref={slotRef} className="size-full" />
      </div>
    </>
  );
}
