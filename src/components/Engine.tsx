"use client";
import { useEffect, useRef } from "react";
import { primeUpNext, useCurrentTrack, useLibrary } from "@/lib/store";
import { usePlayback, engine } from "@/lib/playback";
import { loadBlob } from "@/lib/files";
import { loadYouTubeApi, type YTPlayer } from "@/lib/youtube";
import { toast } from "@/lib/toast";
import Icon from "./Icon";

// Tiny silent clip, used once to "unlock" the audio element on the first tap (iOS/Android).
const SILENT =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAIARKwAABCxAgAEABAAZGF0YQQAAAAAAAAA";

/**
 * Headless audio engine: one <audio> for files, one YouTube IFrame player for links.
 *
 * Built so music keeps going when you switch apps or lock the phone:
 *  - track changes are driven by a synchronous store subscription (no React render in between),
 *  - the next file is preloaded, so auto-advance happens inside the `ended` event,
 *  - Media Session + audioSession tell the OS this is media playback.
 */
export default function Engine() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const ytRef = useRef<YTPlayer | null>(null);
  const ytReady = useRef(false);
  const pending = useRef<{ vid: string; autoplay: boolean } | null>(null);
  const kind = useRef<"file" | "youtube" | null>(null);
  const urlRef = useRef<string | null>(null);
  const loadedFileId = useRef<string | null>(null);
  const preload = useRef<{ id: string; url: string } | null>(null);
  const token = useRef(0);
  const unlocking = useRef(false);
  const userPaused = useRef(false);
  const wasPlaying = useRef(false);

  const track = useCurrentTrack();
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

  const onPlayBlocked = (e: unknown) => {
    setPB({ loading: false });
    if ((e as Error)?.name === "NotAllowedError") toast("Tap play to start the music.");
  };

  // ---- preload the next file so the switch can happen instantly, even in the background ----
  const clearPreload = () => {
    if (preload.current) { URL.revokeObjectURL(preload.current.url); preload.current = null; }
  };
  const schedulePreload = () => {
    const lib = useLibrary.getState();
    const t = lib.upNext ? lib.tracks.find((x) => x.id === lib.upNext) : undefined;
    if (!t || t.kind !== "file") { clearPreload(); return; }
    if (preload.current?.id === t.id || loadedFileId.current === t.id) return;
    clearPreload();
    loadBlob(t.id).then((blob) => {
      if (!blob || useLibrary.getState().upNext !== t.id || preload.current?.id === t.id) return;
      clearPreload();
      preload.current = { id: t.id, url: URL.createObjectURL(blob) };
    });
  };

  // ---- load whatever is "current" in the store ----
  const loadTrack = () => {
    const s = useLibrary.getState();
    const t = s.tracks.find((x) => x.id === s.currentId);
    const autoplay = s.nonce > 0; // 0 = restored after a page load: stay paused
    const my = ++token.current;
    const a = audioRef.current;
    const pb = usePlayback.getState();

    // Same file again (repeat one): rewind instead of reloading.
    if (a && t?.kind === "file" && loadedFileId.current === t.id && a.getAttribute("src")) {
      kind.current = "file";
      a.currentTime = 0;
      pb.set({ time: 0 });
      if (autoplay) a.play().catch(onPlayBlocked);
      return;
    }

    pb.set({ time: 0, duration: t?.duration ?? 0, playing: false, loading: !!t });
    a?.pause();
    if (ytRef.current && ytReady.current) { try { ytRef.current.stopVideo(); } catch {} }

    if (!t) {
      kind.current = null;
      loadedFileId.current = null;
      if (a) { a.removeAttribute("src"); a.load(); }
      if (urlRef.current) { URL.revokeObjectURL(urlRef.current); urlRef.current = null; }
      return;
    }
    kind.current = t.kind;

    if (t.kind === "file") {
      loadedFileId.current = null;
      const begin = (url: string) => {
        const el = audioRef.current;
        if (!el) return;
        const old = urlRef.current;
        urlRef.current = url;
        loadedFileId.current = t.id;
        el.src = url;
        if (old && old !== url) URL.revokeObjectURL(old);
        applyVolume();
        if (autoplay) el.play().catch(onPlayBlocked);
        schedulePreload();
      };
      if (preload.current?.id === t.id) {
        const url = preload.current.url;
        preload.current = null;
        begin(url); // synchronous: works while the app is in the background
        return;
      }
      loadBlob(t.id).then((blob) => {
        if (my !== token.current) return;
        if (!blob) {
          toast("This song's file is missing from the browser. Restore a backup or remove it.", "error");
          usePlayback.getState().set({ loading: false });
          return;
        }
        begin(URL.createObjectURL(blob));
      });
      return;
    }

    // YouTube
    loadedFileId.current = null;
    if (a) { a.removeAttribute("src"); a.load(); }
    if (urlRef.current) { URL.revokeObjectURL(urlRef.current); urlRef.current = null; }

    const startYT = (YT: NonNullable<Window["YT"]>) => {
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
            if (e.data === 1) { userPaused.current = false; usePlayback.getState().set({ playing: true, loading: false }); }
            else if (e.data === 2) usePlayback.getState().set({ playing: false });
            else if (e.data === 3) usePlayback.getState().set({ loading: true });
            else if (e.data === 5) usePlayback.getState().set({ loading: false, duration: e.target.getDuration() || 0 });
            else if (e.data === 0) { usePlayback.getState().set({ playing: false }); useLibrary.getState().next(true); }
            if (e.data === 1 || e.data === 5) {
              const lib = useLibrary.getState();
              const cur = lib.tracks.find((x) => x.id === lib.currentId);
              if (cur?.kind === "youtube" && cur.title.startsWith("YouTube video")) {
                const d = e.target.getVideoData?.();
                if (d?.title) lib.updateTrack(cur.id, { title: d.title, artist: d.author });
              }
            }
          },
          onError: () => {
            toast("This video can't be played here. It may be private, removed, or not allow embedding.", "error");
            usePlayback.getState().set({ playing: false, loading: false });
          },
        },
      });
    };
    if (window.YT?.Player) startYT(window.YT);
    else
      loadYouTubeApi()
        .then(startYT)
        .catch(() => {
          toast("Couldn't reach YouTube. Check your connection and try again.", "error");
          usePlayback.getState().set({ loading: false });
        });
    schedulePreload();
  };

  // ---- react to the store the moment it changes (synchronously) ----
  useEffect(() => {
    loadTrack();
    primeUpNext();
    schedulePreload();
    const unsub = useLibrary.subscribe((s, p) => {
      if (s.currentId !== p.currentId || s.nonce !== p.nonce) loadTrack();
      else if (s.upNext !== p.upNext) schedulePreload();
    });
    return () => { unsub(); clearPreload(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- unlock audio on the first tap, so a track can start after async loading ----
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const unlock = () => {
      document.removeEventListener("pointerdown", unlock, true);
      document.removeEventListener("keydown", unlock, true);
      if (a.getAttribute("src")) return; // already holds a real song
      unlocking.current = true;
      a.src = SILENT;
      const done = () => {
        unlocking.current = false;
        if (a.getAttribute("src") === SILENT) { a.pause(); a.removeAttribute("src"); a.load(); }
        usePlayback.getState().set({ playing: !a.paused && !!a.getAttribute("src") && a.getAttribute("src") !== SILENT });
      };
      a.play().then(done, done);
    };
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
    return () => {
      document.removeEventListener("pointerdown", unlock, true);
      document.removeEventListener("keydown", unlock, true);
    };
  }, []);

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
      userPaused.current = false;
      if (kind.current === "file") audioRef.current?.play().catch(onPlayBlocked);
      else if (kind.current === "youtube" && ytReady.current) ytRef.current?.playVideo();
    };
    engine.pause = () => {
      userPaused.current = true;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- OS-level media integration: lock screen, notification shade, headphones ----
  useEffect(() => {
    const as = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (as) { try { as.type = "playback"; } catch {} } // iOS 17+: keep playing in the background
  }, []);

  useEffect(() => {
    if (!("mediaSession" in navigator) || !track) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist ?? "My Music Box",
      album: "My Music Box",
      artwork: track.thumb
        ? [{ src: track.thumb, sizes: "320x180", type: "image/jpeg" }]
        : [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
    });
  }, [track]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const set = (a: MediaSessionAction, h: MediaSessionActionHandler) => { try { ms.setActionHandler(a, h); } catch {} };
    set("play", () => engine.play());
    set("pause", () => engine.pause());
    set("stop", () => engine.pause());
    set("previoustrack", () => engine.skipPrev());
    set("nexttrack", () => useLibrary.getState().next());
    set("seekbackward", () => engine.seekBy(-10));
    set("seekforward", () => engine.seekBy(10));
    set("seekto", (d) => { if (d.seekTime != null) engine.seek(d.seekTime); });
  }, []);

  useEffect(() => {
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [playing]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    let last = 0;
    return usePlayback.subscribe((s) => {
      const now = Date.now();
      if (now - last < 1000 || !(s.duration > 0)) return;
      last = now;
      try {
        navigator.mediaSession.setPositionState({ duration: s.duration, position: Math.min(s.time, s.duration), playbackRate: 1 });
      } catch {}
    });
  }, []);

  // ---- coming back to the app: if the system paused a YouTube video, pick it back up ----
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) { wasPlaying.current = usePlayback.getState().playing; return; }
      if (kind.current === "youtube" && wasPlaying.current && !userPaused.current && !usePlayback.getState().playing) engine.play();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const videoVisible = showVideo && track?.kind === "youtube";
  return (
    <>
      <audio
        ref={audioRef} preload="auto"
        onPlay={() => { if (!unlocking.current) setPB({ playing: true, loading: false }); }}
        onPause={() => { if (!unlocking.current) setPB({ playing: false }); }}
        onWaiting={() => setPB({ loading: true })}
        onCanPlay={() => setPB({ loading: false })}
        onTimeUpdate={(e) => { if (!unlocking.current) setPB({ time: e.currentTarget.currentTime }); }}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (e.currentTarget.getAttribute("src") !== SILENT) setPB({ duration: isFinite(d) ? d : 0, loading: false });
        }}
        onEnded={() => useLibrary.getState().next(true)}
        onError={() => {
          const src = audioRef.current?.getAttribute("src");
          if (src && src !== SILENT) {
            toast("This file couldn't be played. Your browser may not support its format.", "error");
            setPB({ loading: false, playing: false });
          }
        }}
      />
      <div
        className={
          videoVisible
            ? "glass-strong fixed bottom-36 right-4 z-40 aspect-video w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-black md:bottom-28"
            : "pointer-events-none fixed -left-[9999px] top-0 aspect-video w-80"
        }
      >
        {videoVisible && (
          <button type="button" onClick={() => setPB({ showVideo: false })} aria-label="Hide video"
            className="absolute right-1.5 top-1.5 z-10 grid size-9 place-items-center rounded-full bg-walnut/80 text-cream">
            <Icon name="x" className="size-4" />
          </button>
        )}
        <div id="yt-slot" ref={slotRef} className="size-full" />
      </div>
    </>
  );
}
