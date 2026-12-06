"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Playlist, RepeatMode, Track, ViewMode } from "./types";
import { deleteBlob } from "./files";
import { newId } from "./format";

export type NewTrack = Omit<Track, "id" | "favourite" | "addedAt"> & { id?: string };

interface Library {
  tracks: Track[];
  playlists: Playlist[];
  recent: string[];
  currentId: string | null;
  queue: string[];
  history: string[];
  volume: number; // 0..1
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  view: ViewMode;
  nonce: number; // bumps on every "start playing" (not persisted)
  upNext: string | null; // pre-picked next song so it can be preloaded (not persisted)

  addTrack: (t: NewTrack) => string;
  updateTrack: (id: string, patch: Partial<Track>) => void;
  removeTrack: (id: string) => void;
  toggleFav: (id: string) => void;

  play: (id: string, queue?: string[]) => void;
  next: (auto?: boolean) => void;
  prevTrack: () => void;

  createPlaylist: (name: string) => string;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  togglePlaylistTrack: (playlistId: string, trackId: string) => void;
  movePlaylistTrack: (playlistId: string, trackId: string, dir: -1 | 1) => void;

  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setView: (v: ViewMode) => void;
  importLibrary: (d: { tracks: Track[]; playlists: Playlist[] }) => void;
}

const activeQueue = (s: Library) =>
  s.currentId && s.queue.includes(s.currentId) ? s.queue : s.tracks.map((t) => t.id);

/** Which song follows the current one. `auto` = the song ended by itself. */
function computeNext(s: Library, auto: boolean): string | undefined {
  if (!s.currentId) return undefined;
  const q = activeQueue(s);
  const i = q.indexOf(s.currentId);
  if (s.shuffle && q.length > 1) {
    const others = q.filter((x) => x !== s.currentId);
    return others[Math.floor(Math.random() * others.length)];
  }
  if (i >= 0 && i < q.length - 1) return q[i + 1];
  if (!auto || s.repeat === "all") return q[0];
  return undefined;
}

function start(s: Library, id: string, queue?: string[]): Partial<Library> {
  const history =
    s.currentId && s.currentId !== id ? [...s.history, s.currentId].slice(-50) : s.history;
  const patch: Partial<Library> = {
    currentId: id,
    nonce: s.nonce + 1,
    history,
    recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 30),
    ...(queue ? { queue } : {}),
  };
  return { ...patch, upNext: computeNext({ ...s, ...patch } as Library, true) ?? null };
}

export const useLibrary = create<Library>()(
  persist(
    (set, get) => ({
      tracks: [],
      playlists: [],
      recent: [],
      currentId: null,
      queue: [],
      history: [],
      volume: 0.8,
      muted: false,
      shuffle: false,
      repeat: "off",
      view: "list",
      nonce: 0,
      upNext: null,

      addTrack: (t) => {
        const id = t.id ?? newId();
        set((s) => ({ tracks: [{ ...t, id, favourite: false, addedAt: Date.now() }, ...s.tracks] }));
        return id;
      },
      updateTrack: (id, patch) =>
        set((s) => ({ tracks: s.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      removeTrack: (id) => {
        if (get().tracks.find((t) => t.id === id)?.kind === "file") void deleteBlob(id);
        set((s) => ({
          tracks: s.tracks.filter((t) => t.id !== id),
          playlists: s.playlists.map((p) => ({ ...p, trackIds: p.trackIds.filter((x) => x !== id) })),
          recent: s.recent.filter((x) => x !== id),
          queue: s.queue.filter((x) => x !== id),
          history: s.history.filter((x) => x !== id),
          currentId: s.currentId === id ? null : s.currentId,
          upNext: s.upNext === id ? null : s.upNext,
        }));
      },
      toggleFav: (id) =>
        set((s) => ({ tracks: s.tracks.map((t) => (t.id === id ? { ...t, favourite: !t.favourite } : t)) })),

      play: (id, queue) => set((s) => start(s, id, queue)),
      next: (auto = false) =>
        set((s) => {
          if (!s.currentId) return {};
          if (auto && s.repeat === "one") return { nonce: s.nonce + 1 };
          const picked = s.upNext && s.upNext !== s.currentId && s.tracks.some((t) => t.id === s.upNext) ? s.upNext : undefined;
          const nid = picked ?? computeNext(s, auto);
          return nid ? start(s, nid, activeQueue(s)) : {};
        }),
      prevTrack: () =>
        set((s) => {
          if (!s.currentId) return {};
          const hist = [...s.history];
          let pid = hist.pop();
          while (pid && !s.tracks.some((t) => t.id === pid)) pid = hist.pop();
          if (!pid) {
            const q = activeQueue(s);
            const i = q.indexOf(s.currentId);
            pid = q[(i - 1 + q.length) % q.length];
          }
          if (!pid) return {};
          return {
            currentId: pid,
            nonce: s.nonce + 1,
            history: hist,
            recent: [pid, ...s.recent.filter((x) => x !== pid)].slice(0, 30),
          };
        }),

      createPlaylist: (name) => {
        const id = newId();
        set((s) => ({
          playlists: [...s.playlists, { id, name: name.trim() || "Untitled playlist", trackIds: [], createdAt: Date.now() }],
        }));
        return id;
      },
      renamePlaylist: (id, name) =>
        set((s) => ({ playlists: s.playlists.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p)) })),
      deletePlaylist: (id) => set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),
      togglePlaylistTrack: (pid, tid) =>
        set((s) => ({
          playlists: s.playlists.map((p) =>
            p.id !== pid
              ? p
              : { ...p, trackIds: p.trackIds.includes(tid) ? p.trackIds.filter((x) => x !== tid) : [...p.trackIds, tid] }
          ),
        })),
      movePlaylistTrack: (pid, tid, dir) =>
        set((s) => ({
          playlists: s.playlists.map((p) => {
            if (p.id !== pid) return p;
            const ids = [...p.trackIds];
            const i = ids.indexOf(tid);
            const j = i + dir;
            if (i < 0 || j < 0 || j >= ids.length) return p;
            [ids[i], ids[j]] = [ids[j], ids[i]];
            return { ...p, trackIds: ids };
          }),
        })),

      setVolume: (v) => set({ volume: Math.min(1, Math.max(0, v)), muted: false }),
      toggleMute: () => set((s) => ({ muted: !s.muted })),
      toggleShuffle: () =>
        set((s) => ({ shuffle: !s.shuffle, upNext: computeNext({ ...s, shuffle: !s.shuffle }, true) ?? null })),
      cycleRepeat: () =>
        set((s) => {
          const repeat: RepeatMode = s.repeat === "off" ? "all" : s.repeat === "all" ? "one" : "off";
          return { repeat, upNext: computeNext({ ...s, repeat }, true) ?? null };
        }),
      setView: (view) => set({ view }),

      importLibrary: (d) =>
        set((s) => {
          const have = new Set(s.tracks.map((t) => t.id));
          const fresh = d.tracks.filter((t) => !have.has(t.id));
          const all = new Set([...have, ...fresh.map((t) => t.id)]);
          const lists = new Map(s.playlists.map((p) => [p.id, p]));
          for (const p of d.playlists)
            if (!lists.has(p.id)) lists.set(p.id, { ...p, trackIds: p.trackIds.filter((i) => all.has(i)) });
          return { tracks: [...s.tracks, ...fresh], playlists: [...lists.values()] };
        }),
    }),
    {
      name: "music-box:v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({
        tracks: s.tracks,
        playlists: s.playlists,
        recent: s.recent,
        currentId: s.currentId,
        queue: s.queue,
        history: s.history,
        volume: s.volume,
        muted: s.muted,
        shuffle: s.shuffle,
        repeat: s.repeat,
        view: s.view,
      }),
    }
  )
);

/** Pre-pick the next song after a page reload so it can be preloaded. */
export const primeUpNext = () =>
  useLibrary.setState((s) => ({ upNext: computeNext(s, true) ?? null }));

export const useCurrentTrack = () => useLibrary((s) => s.tracks.find((t) => t.id === s.currentId));
