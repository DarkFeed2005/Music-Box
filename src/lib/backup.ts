import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { useLibrary } from "./store";
import { loadBlob, saveBlob } from "./files";
import type { Playlist, Track } from "./types";

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** One .zip: library.json + every stored audio file. */
export async function exportBackup() {
  const s = useLibrary.getState();
  const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {};
  files["library.json"] = strToU8(
    JSON.stringify({ app: "music-box", version: 1, exportedAt: Date.now(), tracks: s.tracks, playlists: s.playlists }, null, 2)
  );
  for (const t of s.tracks) {
    if (t.kind !== "file") continue;
    const blob = await loadBlob(t.id);
    if (blob) files[`audio/${t.id}`] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }];
  }
  const zipped = zipSync(files);
  const day = new Date().toISOString().slice(0, 10);
  download(new Blob([zipped as unknown as BlobPart], { type: "application/zip" }), `music-box-backup-${day}.zip`);
  return s.tracks.length;
}

/** Merges a backup into the current library (existing songs are kept). */
export async function restoreBackup(file: File) {
  let data: Record<string, Uint8Array>;
  try {
    data = unzipSync(new Uint8Array(await file.arrayBuffer()));
  } catch {
    throw new Error("That file isn't a valid backup (.zip).");
  }
  const raw = data["library.json"];
  if (!raw) throw new Error("This zip doesn't look like a Music Box backup.");
  const meta = JSON.parse(strFromU8(raw)) as { tracks?: Track[]; playlists?: Playlist[] };
  if (!Array.isArray(meta.tracks)) throw new Error("The backup's library data is damaged.");

  const have = new Set(useLibrary.getState().tracks.map((t) => t.id));
  const restorable: Track[] = [];
  for (const t of meta.tracks) {
    if (have.has(t.id)) continue;
    if (t.kind === "file") {
      const bytes = data[`audio/${t.id}`];
      if (!bytes) continue;
      await saveBlob(t.id, new Blob([bytes as unknown as BlobPart], { type: t.mime || "audio/mpeg" }));
    }
    restorable.push(t);
  }
  useLibrary.getState().importLibrary({ tracks: restorable, playlists: meta.playlists ?? [] });
  return restorable.length;
}
