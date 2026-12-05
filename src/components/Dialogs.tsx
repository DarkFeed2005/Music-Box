"use client";
import { useState, type FormEvent } from "react";
import { useUI } from "@/lib/ui";
import { useLibrary } from "@/lib/store";
import Dialog from "./Dialog";
import Icon from "./Icon";

function Actions({ children }: { children: React.ReactNode }) {
  return <div className="mt-5 flex justify-end gap-2">{children}</div>;
}

function AddToPlaylist({ trackId }: { trackId: string }) {
  const playlists = useLibrary((s) => s.playlists);
  const toggle = useLibrary((s) => s.togglePlaylistTrack);
  const create = useLibrary((s) => s.createPlaylist);
  const close = useUI((s) => s.close);
  const [name, setName] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    toggle(create(name), trackId);
    setName("");
  };
  return (
    <>
      {playlists.length === 0 ? (
        <p className="mb-3 text-sm text-muted">You have no playlists yet. Create your first one below.</p>
      ) : (
        <ul className="mb-4 max-h-60 space-y-1 overflow-y-auto">
          {playlists.map((p) => {
            const inList = p.trackIds.includes(trackId);
            return (
              <li key={p.id}>
                <button type="button" aria-pressed={inList} onClick={() => toggle(p.id, trackId)}
                  className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-left hover:bg-brass-soft/40">
                  <span className="truncate">{p.name}</span>
                  <span className={`grid size-6 place-items-center rounded-full ${inList ? "bg-walnut text-cream" : "border border-brass-soft"}`}>
                    {inList && <Icon name="check" className="size-3.5" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <form onSubmit={submit} className="flex gap-2">
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" aria-label="New playlist name" />
        <button className="btn btn-soft shrink-0" disabled={!name.trim()}>Create</button>
      </form>
      <Actions><button type="button" className="btn btn-primary" onClick={close}>Done</button></Actions>
    </>
  );
}

function RenameTrack({ trackId }: { trackId: string }) {
  const track = useLibrary((s) => s.tracks.find((t) => t.id === trackId));
  const update = useLibrary((s) => s.updateTrack);
  const close = useUI((s) => s.close);
  const [title, setTitle] = useState(track?.title ?? "");
  const [artist, setArtist] = useState(track?.artist ?? "");
  if (!track) return null;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (title.trim()) { update(trackId, { title: title.trim(), artist: artist.trim() || undefined }); close(); } }} className="space-y-3">
      <label className="block text-sm font-medium">Title
        <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
      </label>
      <label className="block text-sm font-medium">Artist
        <input className="input mt-1" value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Optional" />
      </label>
      <Actions>
        <button type="button" className="btn btn-soft" onClick={close}>Cancel</button>
        <button className="btn btn-primary" disabled={!title.trim()}>Save changes</button>
      </Actions>
    </form>
  );
}

function Confirm({ text, action, onConfirm }: { text: string; action: string; onConfirm: () => void }) {
  const close = useUI((s) => s.close);
  return (
    <>
      <p className="text-sm text-muted">{text}</p>
      <Actions>
        <button type="button" className="btn btn-soft" onClick={close}>Cancel</button>
        <button type="button" className="btn btn-danger" onClick={() => { onConfirm(); close(); }}>{action}</button>
      </Actions>
    </>
  );
}

function RenamePlaylist({ id }: { id: string }) {
  const pl = useLibrary((s) => s.playlists.find((p) => p.id === id));
  const rename = useLibrary((s) => s.renamePlaylist);
  const close = useUI((s) => s.close);
  const [name, setName] = useState(pl?.name ?? "");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { rename(id, name); close(); } }}>
      <input className="input" value={name} onChange={(e) => setName(e.target.value)} aria-label="Playlist name" autoFocus />
      <Actions>
        <button type="button" className="btn btn-soft" onClick={close}>Cancel</button>
        <button className="btn btn-primary" disabled={!name.trim()}>Save name</button>
      </Actions>
    </form>
  );
}

const KEYS: [string, string][] = [
  ["Space", "Play or pause"], ["← →", "Back or forward 5 seconds"], ["↑ ↓", "Volume up or down"],
  ["N / P", "Next or previous song"], ["M", "Mute"], ["L", "Favourite the current song"],
  ["F", "Full screen player"], ["?", "Show these shortcuts"],
];

export default function Dialogs() {
  const dialog = useUI((s) => s.dialog);
  const close = useUI((s) => s.close);
  const track = useLibrary((s) => (dialog && "trackId" in dialog ? s.tracks.find((t) => t.id === dialog.trackId) : undefined));
  const playlist = useLibrary((s) => (dialog && "playlistId" in dialog ? s.playlists.find((p) => p.id === dialog.playlistId) : undefined));
  const removeTrack = useLibrary((s) => s.removeTrack);
  const deletePlaylist = useLibrary((s) => s.deletePlaylist);

  const title =
    dialog?.type === "addToPlaylist" ? "Add to playlist"
    : dialog?.type === "renameTrack" ? "Edit details"
    : dialog?.type === "removeTrack" ? "Remove this song?"
    : dialog?.type === "renamePlaylist" ? "Rename playlist"
    : dialog?.type === "deletePlaylist" ? "Delete this playlist?"
    : dialog?.type === "shortcuts" ? "Keyboard shortcuts" : "";

  return (
    <Dialog open={!!dialog} onClose={close} title={title}>
      {dialog?.type === "addToPlaylist" && <AddToPlaylist trackId={dialog.trackId} />}
      {dialog?.type === "renameTrack" && <RenameTrack trackId={dialog.trackId} />}
      {dialog?.type === "removeTrack" && track && (
        <Confirm action="Remove song" onConfirm={() => removeTrack(track.id)}
          text={track.kind === "file" ? `“${track.title}” will be removed from your box, and its stored file will be deleted from this browser.` : `“${track.title}” will be removed from your box and any playlists.`} />
      )}
      {dialog?.type === "renamePlaylist" && playlist && <RenamePlaylist id={playlist.id} />}
      {dialog?.type === "deletePlaylist" && playlist && (
        <Confirm action="Delete playlist" onConfirm={() => deletePlaylist(playlist.id)}
          text={`“${playlist.name}” will be deleted. The songs stay in your library.`} />
      )}
      {dialog?.type === "shortcuts" && (
        <dl className="space-y-2 text-sm">
          {KEYS.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4">
              <dd className="text-muted">{v}</dd>
              <dt className="rounded-lg border border-brass-soft bg-cream px-2 py-0.5 font-mono text-xs">{k}</dt>
            </div>
          ))}
        </dl>
      )}
    </Dialog>
  );
}
