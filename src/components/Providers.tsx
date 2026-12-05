"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useLibrary } from "@/lib/store";
import Preloader from "./Preloader";

const MIN_MS = 1500; // first visit of a session: let the opening scene play
const FADE_MS = 500;

export default function Providers({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const seen = sessionStorage.getItem("mb-splash") === "1";
    const minWait = seen ? 0 : MIN_MS;
    sessionStorage.setItem("mb-splash", "1");
    const started = performance.now();

    Promise.resolve(useLibrary.persist.rehydrate()).finally(() => {
      setReady(true);
      const wait = Math.max(0, minWait - (performance.now() - started));
      setTimeout(() => {
        setLeaving(true);
        setTimeout(() => setGone(true), FADE_MS);
      }, wait);
    });

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <>
      {ready && children}
      {!gone && <Preloader leaving={leaving} />}
    </>
  );
}
