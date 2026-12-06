"use client";
import { useRef, useState, type FormEvent } from "react";
import { useLibrary } from "@/lib/store";
import { extractYouTubeIds, fetchYouTubeMeta } from "@/lib/youtube";
import { saveBlob, readDuration } from "@/lib/files";
import { guessMime, newId, parseFileName } from "@/lib/format";
import { toast } from "@/lib/toast";
import Icon from "./Icon";

const AUDIO_EXT = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba)$/i;

export default function AddMedia() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  /** Play a batch in the order it was added, then continue through the rest of the library. */
  const playBatch = (ids: string[]) => {
    if (!ids.length) return;
    const lib = useLibrary.getState();
    const rest = lib.tracks.map((t) => t.id).filter((id) => !ids.includes(id));
    lib.play(ids[0], [...ids, ...rest]);
  };

  async function addLinks(e: FormEvent) {
    e.preventDefault();
    const { ids, invalid } = extractYouTubeIds(url);
    if (!ids.length) {
      setError("Paste a YouTube link, like youtube.com/watch?v=… or youtu.be/…");
      return;
    }
    setBusy(true);
    setError("");
    const batch: string[] = [];
    let added = 0;
    let failed = 0;
    for (const ytId of ids) {
      const existing = useLibrary.getState().tracks.find((t) => t.ytId === ytId);
      if (existing) { batch.push(existing.id); continue; }
      try {
        const meta = await fetchYouTubeMeta(ytId);
        const id = useLibrary.getState().addTrack({ kind: "youtube", ytId, ...meta });
        batch.push(id);
        added++;
      } catch { failed++; }
    }
    setBusy(false);
    const problems = [
      failed && `${failed} video${failed > 1 ? "s" : ""} can't be played here (private, removed, or embedding is off).`,
      invalid.length && `${invalid.length} link${invalid.length > 1 ? "s" : ""} weren't recognised as YouTube.`,
    ].filter(Boolean);
    if (problems.length) setError(problems.join(" ")); else setUrl("");
    if (added) toast(added === 1 ? "Added to your box" : `Added ${added} songs`, "success");
    else if (batch.length && !problems.length) toast("Already in your box");
    playBatch(batch);
  }

  async function addFiles(list: FileList | File[]) {
    const files = Array.from(list).filter((f) => f.type.startsWith("audio/") || AUDIO_EXT.test(f.name));
    if (!files.length) { setError("Choose audio files, such as MP3 or M4A."); return; }
    setBusy(true);
    setError("");
    const batch: string[] = [];
    let added = 0;
    for (const f of files) {
      const id = newId();
      const mime = guessMime(f);
      try {
        await saveBlob(id, new Blob([f], { type: mime }));
      } catch {
        setError("Your browser is out of storage space. Remove a few songs or free up disk space, then try again.");
        break;
      }
      const duration = await readDuration(f);
      useLibrary.getState().addTrack({ id, kind: "file", ...parseFileName(f.name), size: f.size, duration, mime });
      batch.push(id);
      added++;
    }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
    navigator.storage?.persist?.().catch(() => {});
    if (added) toast(added === 1 ? "Added to your box" : `Added ${added} songs`, "success");
    playBatch(batch);
  }

  return (
    <div className="space-y-4">
      <form onSubmit={addLinks} className="space-y-2">
        <label htmlFor="yt-link" className="block text-sm font-medium">Add a YouTube link</label>
        <div className="flex min-w-0 gap-2">
          <input id="yt-link" className="input" value={url} onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste one or more links" inputMode="url" autoComplete="off" aria-describedby={error ? "add-error" : undefined} />
          <button type="submit" className="btn btn-primary shrink-0" disabled={busy || !url.trim()}>
            {busy ? "Adding…" : "Add link"}
          </button>
        </div>
      </form>

      <label
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void addFiles(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-3xl border-2 border-dashed px-4 py-6 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brass ${
          drag ? "border-brass bg-brass-soft/50" : "border-brass-soft bg-paper/50 hover:bg-brass-soft/25"
        }`}
      >
        <Icon name="upload" className="size-6 text-brass" />
        <span className="font-medium">Add my MP3 / M4A</span>
        <span className="text-sm text-muted">Choose files or drop them here. They stay on this device.</span>
        <input ref={fileRef} type="file" multiple accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac" className="sr-only"
          onChange={(e) => e.target.files && void addFiles(e.target.files)} />
      </label>

      {error && <p id="add-error" role="alert" className="rounded-2xl bg-rose/10 px-4 py-2.5 text-sm text-rose">{error}</p>}
    </div>
  );
}
