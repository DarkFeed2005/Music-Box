# My Music Box

A luxury vintage music player for your own audio files and YouTube links. Built with Next.js, TypeScript and Tailwind CSS. No backend, no account: everything lives in your browser.

## Features

- **Your own files:** add MP3, M4A, AAC, WAV, OGG, FLAC. Choose files or drag and drop. Stored in IndexedDB, with a running size count.
- **YouTube links:** paste one or many links (watch, youtu.be, shorts, music.youtube.com). Title and artwork are fetched automatically. Optional video window.
- **Player:** spinning record with tonearm, seek bar, volume and mute, previous and next, shuffle, repeat (off, all, one), full screen mode (Esc to exit).
- **Library:** search, sort, filter (favourites, my files, YouTube), list or grid view, play all, shuffle.
- **Playlists:** create, rename, delete, reorder, plus a built-in Favourites list.
- **Per song:** favourite, add to playlist, edit title and artist, share, remove.
- **Recent:** the last songs you played, on the home page.
- **Backup and restore:** one `.zip` with your library and audio files; restoring merges into the current box.
- **Everywhere:** keyboard shortcuts, lock screen and headphone controls (Media Session), installable PWA with offline app shell, mobile-first layout, reduced-motion support.

- **Glass design:** frosted-glass panels, bars and menus over soft warm light that picks up the current song's artwork.
- **Keeps playing in the background:** switch apps or lock your phone and your own files carry on, moving to the next song by themselves. Lock screen, notification and headphone controls work too. See the notes below for YouTube.
- **Opening scene:** a themed preloader (record spins up, needle drops) that plays once per session.
- **Credit:** a subtle "Made by KpolitX" mark in the footer, the preloader and the full screen player.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

Deploy to Vercel by importing the repo. No environment variables needed.

## Keyboard shortcuts

| Key | Action |
|---|---|
| Space | Play or pause |
| Left / Right | Back or forward 5 seconds |
| Up / Down | Volume |
| N / P | Next or previous |
| M | Mute |
| L | Favourite the current song |
| F | Full screen player |
| ? | Show shortcuts |

## Structure

```
src/
  app/            layout, pages (home, library, playlists), manifest
  components/     Engine (audio + YouTube), PlayerCard, Disc, Transport, TrackItem, dialogs...
  lib/
    store.ts      persisted library, queue, playlists (Zustand)
    playback.ts   runtime playback state + imperative controls
    files.ts      IndexedDB audio storage
    youtube.ts    link parsing, oEmbed, IFrame API loader
    backup.ts     zip export and restore (fflate)
public/           icons, service worker
```

## Good to know

- **Background playback:** your own MP3/M4A files keep playing when you switch apps or lock the screen (best when installed to the home screen). YouTube links follow YouTube's and the browser's rules: iOS usually pauses embedded videos in the background, and some Android browsers do too. The app tries to resume when you return.

- Songs are stored in this browser only. Clearing site data deletes them, so use **Backup library** now and then.
- Large libraries make backups big, because the zip is built in memory.
- YouTube videos only play if the owner allows embedding. Background playback on iOS isn't guaranteed.
- Browsers may refuse to autoplay until you tap once; after that it works normally.
- Your own files can't be shared as links, only as files from your device.
