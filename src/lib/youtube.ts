export interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  setVolume(v: number): void;
  mute(): void;
  unMute(): void;
  loadVideoById(id: string): void;
  cueVideoById(id: string): void;
  getVideoData(): { title: string; author: string };
}

declare global {
  interface Window {
    YT?: { Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function parseYouTubeId(input: string): string | null {
  const raw = input.trim();
  if (/^[\w-]{11}$/.test(raw)) return raw;
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    const host = u.hostname.replace(/^(www|m|music)\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).match(/^[\w-]{11}/)?.[0] ?? null;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const v = u.searchParams.get("v");
      if (v && /^[\w-]{11}$/.test(v)) return v;
      return u.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{11})/)?.[2] ?? null;
    }
  } catch {}
  return null;
}

export function extractYouTubeIds(text: string) {
  const ids: string[] = [];
  const invalid: string[] = [];
  for (const part of text.split(/[\s,]+/).filter(Boolean)) {
    const id = parseYouTubeId(part);
    if (!id) invalid.push(part);
    else if (!ids.includes(id)) ids.push(id);
  }
  return { ids, invalid };
}

export async function fetchYouTubeMeta(id: string) {
  const thumb = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`
    );
    if ([401, 403, 404].includes(res.status)) throw new Error("unavailable");
    if (res.ok) {
      const j = await res.json();
      return { title: String(j.title), artist: String(j.author_name), thumb };
    }
  } catch (e) {
    if (e instanceof Error && e.message === "unavailable") throw e;
  }
  // Network hiccup: still add it; the real title is filled in once it plays.
  return { title: `YouTube video ${id}`, artist: undefined as string | undefined, thumb };
}

let apiPromise: Promise<NonNullable<Window["YT"]>> | null = null;
export function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve(window.YT!);
      };
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = () => {
        apiPromise = null;
        reject(new Error("YouTube blocked"));
      };
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}
