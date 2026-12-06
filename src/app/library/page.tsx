"use client";
import { useRef, useState, useMemo } from "react";
import { useLibrary } from "@/lib/store";
import type { SortKey } from "@/lib/types";
import { fmtBytes } from "@/lib/format";
import { exportBackup, restoreBackup } from "@/lib/backup";
import { toast } from "@/lib/toast";
import TrackCollection from "@/components/TrackCollection";
import AddMedia from "@/components/AddMedia";
import Icon from "@/components/Icon";

type Filter = "all" | "favourites" | "file" | "youtube";
const FILTERS: [Filter, string][] = [["all", "All"], ["favourites", "Favourites"], ["file", "My files"], ["youtube", "YouTube"]];

export default function LibraryPage() {
  const tracks = useLibrary((s) => s.tracks);
  const view = useLibrary((s) => s.view);
  const setView = useLibrary((s) => s.setView);
  const play = useLibrary((s) => s.play);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("recent");
  const [filter, setFilter] = useState<Filter>("all");
  const [busy, setBusy] = useState<"" | "backup" | "restore">("");
  const restoreRef = useRef<HTMLInputElement>(null);

  const bytes = useMemo(() => tracks.reduce((n, t) => n + (t.size ?? 0), 0), [tracks]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = tracks.filter((t) => {
      if (filter === "favourites" && !t.favourite) return false;
      if (filter === "file" && t.kind !== "file") return false;
      if (filter === "youtube" && t.kind !== "youtube") return false;
      return !needle || t.title.toLowerCase().includes(needle) || (t.artist ?? "").toLowerCase().includes(needle);
    });
    const by = {
      recent: (a: typeof list[number], b: typeof list[number]) => b.addedAt - a.addedAt,
      title: (a: typeof list[number], b: typeof list[number]) => a.title.localeCompare(b.title),
      artist: (a: typeof list[number], b: typeof list[number]) => (a.artist ?? "~").localeCompare(b.artist ?? "~") || a.title.localeCompare(b.title),
      favourites: (a: typeof list[number], b: typeof list[number]) => Number(b.favourite) - Number(a.favourite) || b.addedAt - a.addedAt,
    }[sort];
    return [...list].sort(by);
  }, [tracks, q, sort, filter]);

  const playAll = (shuffle: boolean) => {
    if (!shown.length) return;
    if (shuffle !== useLibrary.getState().shuffle) useLibrary.getState().toggleShuffle();
    const ids = shown.map((t) => t.id);
    play(shuffle ? ids[Math.floor(Math.random() * ids.length)] : ids[0], ids);
  };

  async function onBackup() {
    setBusy("backup");
    try { const n = await exportBackup(); toast(`Backed up ${n} song${n === 1 ? "" : "s"}`, "success"); }
    catch { toast("The backup couldn't be created. Try again with fewer files.", "error"); }
    setBusy("");
  }
  async function onRestore(file?: File) {
    if (!file) return;
    setBusy("restore");
    try { const n = await restoreBackup(file); toast(n ? `Restored ${n} song${n === 1 ? "" : "s"}` : "Nothing new to restore", n ? "success" : "info"); }
    catch (e) { toast(e instanceof Error ? e.message : "The backup couldn't be restored.", "error"); }
    setBusy("");
    if (restoreRef.current) restoreRef.current.value = "";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold sm:text-5xl">Library</h1>
          <p className="mt-1 text-muted">
            {tracks.length} song{tracks.length === 1 ? "" : "s"}, {fmtBytes(bytes)} of your own files stored in this browser
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-primary" disabled={!shown.length} onClick={() => playAll(false)}><Icon name="play" className="size-4" /> Play all</button>
          <button type="button" className="btn btn-soft" disabled={!shown.length} onClick={() => playAll(true)}><Icon name="shuffle" className="size-4" /> Shuffle</button>
        </div>
      </div>

      <details className="panel group px-6 py-4">
        <summary className="flex cursor-pointer list-none items-center gap-2 font-medium">
          <Icon name="plus" className="size-4" /> Add music
        </summary>
        <div className="pt-4"><AddMedia /></div>
      </details>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-40 flex-1 basis-full sm:basis-0">
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 z-10 size-4 -translate-y-1/2 text-muted" />
          <input className="input !pl-10" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search this list" aria-label="Search this list" />
        </div>
        <label className="sr-only" htmlFor="sort">Sort by</label>
        <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="input !w-auto pr-8">
          <option value="recent">Recently added</option>
          <option value="title">Title</option>
          <option value="artist">Artist</option>
          <option value="favourites">Favourites first</option>
        </select>
        <div className="flex rounded-full border border-white/70 bg-white/45 p-1 backdrop-blur-md" role="group" aria-label="View">
          {(["list", "grid"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} aria-label={`${v} view`} onClick={() => setView(v)}
              className={`grid size-9 place-items-center rounded-full pointer-coarse:size-11 ${view === v ? "bg-walnut text-cream" : "text-walnut"}`}>
              <Icon name={v} className="size-4" />
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
        {FILTERS.map(([k, label]) => (
          <button key={k} type="button" className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
        ))}
      </div>

      <TrackCollection
        tracks={shown} view={view}
        empty={tracks.length ? "No songs match. Try a different search or filter." : (
          <><p className="font-display text-2xl text-walnut">Your box is quiet</p><p className="mt-1">Add a file or paste a YouTube link to begin.</p></>
        )}
      />

      <section aria-labelledby="backup-h" className="panel p-6">
        <h2 id="backup-h" className="font-display text-2xl font-semibold">Back up your box</h2>
        <p className="mt-1 max-w-xl text-sm text-muted">
          Your songs live only in this browser. Save a backup file to keep them safe, or to move your box to another device.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" disabled={!tracks.length || !!busy} onClick={onBackup}>
            <Icon name="download" className="size-4" /> {busy === "backup" ? "Preparing…" : "Backup library"}
          </button>
          <label className={`btn btn-soft cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brass ${busy ? "pointer-events-none opacity-40" : ""}`}>
            <Icon name="upload" className="size-4" /> {busy === "restore" ? "Restoring…" : "Restore backup"}
            <input ref={restoreRef} type="file" accept=".zip,application/zip" className="sr-only" onChange={(e) => onRestore(e.target.files?.[0])} />
          </label>
        </div>
      </section>
    </div>
  );
}
