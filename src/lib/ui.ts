import { create } from "zustand";

export type DialogState =
  | null
  | { type: "addToPlaylist"; trackId: string }
  | { type: "renameTrack"; trackId: string }
  | { type: "removeTrack"; trackId: string }
  | { type: "renamePlaylist"; playlistId: string }
  | { type: "deletePlaylist"; playlistId: string }
  | { type: "shortcuts" };

export const useUI = create<{
  dialog: DialogState;
  open: (d: Exclude<DialogState, null>) => void;
  close: () => void;
}>()((set) => ({
  dialog: null,
  open: (dialog) => set({ dialog }),
  close: () => set({ dialog: null }),
}));
