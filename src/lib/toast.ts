import { create } from "zustand";

export type Tone = "info" | "error" | "success";
interface ToastItem { id: number; text: string; tone: Tone }

export const useToasts = create<{ toasts: ToastItem[]; dismiss: (id: number) => void }>()((set) => ({
  toasts: [],
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

let counter = 0;
export function toast(text: string, tone: Tone = "info") {
  const id = ++counter;
  useToasts.setState((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }));
  setTimeout(() => useToasts.getState().dismiss(id), tone === "error" ? 6000 : 3200);
}
