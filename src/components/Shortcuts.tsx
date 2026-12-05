"use client";
import { useEffect } from "react";
import { useLibrary } from "@/lib/store";
import { usePlayback, engine } from "@/lib/playback";
import { useUI } from "@/lib/ui";

export default function Shortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      if (document.querySelector("dialog[open]")) return;
      const lib = useLibrary.getState();
      const has = !!lib.currentId;
      switch (e.key) {
        case " ":
          if (el?.closest("button, a, summary")) return;
          e.preventDefault(); engine.toggle(); break;
        case "ArrowRight": if (has) { e.preventDefault(); engine.seekBy(5); } break;
        case "ArrowLeft": if (has) { e.preventDefault(); engine.seekBy(-5); } break;
        case "ArrowUp": e.preventDefault(); lib.setVolume(lib.volume + 0.05); break;
        case "ArrowDown": e.preventDefault(); lib.setVolume(lib.volume - 0.05); break;
        case "n": case "N": lib.next(); break;
        case "p": case "P": engine.skipPrev(); break;
        case "m": case "M": lib.toggleMute(); break;
        case "l": case "L": if (lib.currentId) lib.toggleFav(lib.currentId); break;
        case "f": case "F": if (has) usePlayback.getState().set({ fullscreen: !usePlayback.getState().fullscreen }); break;
        case "?": useUI.getState().open({ type: "shortcuts" }); break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return null;
}
