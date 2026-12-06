"use client";
import { useMemo, useState, type FormEvent } from "react";
import { useLibrary } from "@/lib/store";
import { useUI } from "@/lib/ui";
import type { Track } from "@/lib/types";
import TrackCollection from "@/components/TrackCollection";
import Icon from "@/components/Icon";

const FAV = "favourites";

export default function PlaylistsPage() {
  const tracks = useLibrary((s) => s.tracks);
  const playlists = useLibrary((s) => s.playlists);
  const view = useLibrary((s) => s.view);
  const setView = useLibrary((s) => s.setView);
  const create = useLibrary((s) => s.createPlaylist);
  const toggle = useLibrary((s) => s.togglePlaylistTrack);
  const move = useLibrary((s) => s.movePlaylistTrack);
  const play = useLibrary((s) => s.play);
  const openDialog = useUI((s) => s.open);
  const [selected, setSelected] = useState(FAV);
  const [name, setName] = useState("");

  const current = playlists.find((p) => p.id === selected);
  const isFav = selected === FAV || !current;

  const items = useMemo(() => {
    if (isFav) return tracks.filter((t) => t.favourite);
    return current!.trackIds.map((id) => tracks.find((t) => t.id === id)).filter((t): t is Track => !!t);
  }, [isFav, tracks, current]);

  const onCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSelected(create(name));
    setName("");
  };

  const playList = (shuffle: boolean) => {
    if (!items.length) return;
    if (shuffle !== useLibrary.getState().shuffle) useLibrary.getState().toggleShuffle();
    const ids = items.map((t) => t.id);
    play(shuffle ? ids[Math.floor(Math.random() * ids.length)] : ids[0], ids);
  };

  const tabs = [{ id: FAV, label: "Favourites", count: tracks.filter((t) => t.favourite).length }, ...playlists.map((p) => ({ id: p.id, label: p.name, count: p.trackIds.length }))];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-4xl font-semibold sm:text-5xl">Playlists</h1>
        <form onSubmit={onCreate} className="flex w-full gap-2 sm:w-auto">
          <input className="input sm:w-64" value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" aria-label="New playlist name" />
          <button className="btn btn-primary shrink-0" disabled={!name.trim()}><Icon name="plus" className="size-4" /> Create</button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Playlists">
        {tabs.map((t) => (
          <button key={t.id} type="button" className="chip" aria-pressed={(isFav ? FAV : selected) === t.id} onClick={() => setSelected(t.id)}>
            {t.label} <span className="opacity-70">{t.count}</span>
          </button>
        ))}
      </div>

      <section className="panel min-w-0 p-3 sm:p-6" aria-label={isFav ? "Favourites" : current!.name}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-2">
          <div>
            <h2 className="font-display text-3xl font-semibold">{isFav ? "Favourites" : current!.name}</h2>
            <p className="text-sm text-muted">{items.length} song{items.length === 1 ? "" : "s"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary" disabled={!items.length} onClick={() => playList(false)}><Icon name="play" className="size-4" /> Play</button>
            <button type="button" className="btn btn-soft" disabled={!items.length} onClick={() => playList(true)}><Icon name="shuffle" className="size-4" /> Shuffle</button>
            {!isFav && (
              <>
                <button type="button" className="icon-btn" aria-label="Rename playlist" onClick={() => openDialog({ type: "renamePlaylist", playlistId: current!.id })}><Icon name="pencil" /></button>
                <button type="button" className="icon-btn !text-rose" aria-label="Delete playlist" onClick={() => openDialog({ type: "deletePlaylist", playlistId: current!.id })}><Icon name="trash" /></button>
              </>
            )}
            <div className="flex rounded-full border border-white/70 bg-white/45 p-1 backdrop-blur-md" role="group" aria-label="View">
              {(["list", "grid"] as const).map((v) => (
                <button key={v} type="button" aria-pressed={view === v} aria-label={`${v} view`} onClick={() => setView(v)}
                  className={`grid size-9 place-items-center rounded-full pointer-coarse:size-11 ${view === v ? "bg-walnut text-cream" : "text-walnut"}`}>
                  <Icon name={v} className="size-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <TrackCollection
          tracks={items} view={view}
          empty={isFav ? "Tap the heart on any song to add it here." : "This playlist is empty. Use “Add to playlist” on any song."}
          renderMenuItems={isFav ? undefined : (t, i) => [
            { icon: "up", label: "Move up", disabled: i === 0, mobileOnly: view === "list", run: () => move(current!.id, t.id, -1) },
            { icon: "down", label: "Move down", disabled: i === items.length - 1, mobileOnly: view === "list", run: () => move(current!.id, t.id, 1) },
            { icon: "x", label: "Remove from playlist", mobileOnly: view === "list", run: () => toggle(current!.id, t.id) },
          ]}
          renderExtra={isFav ? undefined : (t, i) => (
            <span className="hidden sm:flex">
              <button type="button" className="icon-btn" disabled={i === 0} aria-label={`Move ${t.title} up`} onClick={() => move(current!.id, t.id, -1)}><Icon name="up" className="size-4" /></button>
              <button type="button" className="icon-btn" disabled={i === items.length - 1} aria-label={`Move ${t.title} down`} onClick={() => move(current!.id, t.id, 1)}><Icon name="down" className="size-4" /></button>
              <button type="button" className="icon-btn" aria-label={`Remove ${t.title} from playlist`} onClick={() => toggle(current!.id, t.id)}><Icon name="x" className="size-4" /></button>
            </span>
          )}
        />
      </section>
    </div>
  );
}
