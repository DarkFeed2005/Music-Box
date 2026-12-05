import { set, get, del } from "idb-keyval";

/** Audio files live in IndexedDB (localStorage is far too small). */
export const saveBlob = (id: string, blob: Blob) => set(`file:${id}`, blob);
export const loadBlob = (id: string) => get<Blob>(`file:${id}`);
export const deleteBlob = (id: string) => del(`file:${id}`);

export function readDuration(file: Blob): Promise<number | undefined> {
  return new Promise((resolve) => {
    const audio = new Audio();
    const url = URL.createObjectURL(file);
    const done = (d?: number) => {
      URL.revokeObjectURL(url);
      resolve(d);
    };
    audio.preload = "metadata";
    audio.onloadedmetadata = () => done(isFinite(audio.duration) ? audio.duration : undefined);
    audio.onerror = () => done(undefined);
    audio.src = url;
    setTimeout(() => done(undefined), 4000);
  });
}
