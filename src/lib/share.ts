import type { Track } from "./types";
import { loadBlob } from "./files";
import { toast } from "./toast";

export async function shareTrack(t: Track) {
  try {
    if (t.kind === "youtube") {
      const url = `https://youtu.be/${t.ytId}`;
      if (navigator.share) {
        try {
          await navigator.share({ title: t.title, text: t.artist, url });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
        }
      }
      await navigator.clipboard.writeText(url);
      toast("Link copied", "success");
      return;
    }
    const blob = await loadBlob(t.id);
    if (blob) {
      const ext = (t.mime ?? blob.type).split("/")[1]?.replace("mpeg", "mp3") || "mp3";
      const file = new File([blob], `${t.title}.${ext}`, { type: blob.type || t.mime });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: t.title });
          return;
        } catch (e) {
          if ((e as Error).name === "AbortError") return;
        }
      }
    }
    toast("Your own files can't be shared as a link. Send the file itself from your device.");
  } catch {
    toast("Sharing isn't available in this browser.", "error");
  }
}
