import { create } from "zustand";

interface PlaybackState {
  playing: boolean;
  time: number;
  duration: number;
  loading: boolean;
  showVideo: boolean;
  fullscreen: boolean;
  set: (p: Partial<Omit<PlaybackState, "set">>) => void;
}

/** Runtime (non-persisted) playback state. */
export const usePlayback = create<PlaybackState>()((set) => ({
  playing: false,
  time: 0,
  duration: 0,
  loading: false,
  showVideo: false,
  fullscreen: false,
  set: (p) => set(p),
}));

/** Imperative controls — implemented by <Engine /> on mount. */
export const engine = {
  toggle() {},
  play() {},
  pause() {},
  seek(_t: number) {},
  seekBy(_d: number) {},
  skipPrev() {},
};
