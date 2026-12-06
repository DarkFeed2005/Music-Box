"use client";
import { useToasts } from "@/lib/toast";

export default function Toaster() {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismiss);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div key={t.id} role={t.tone === "error" ? "alert" : "status"}
          className={`toast-in pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl px-4 py-3 text-sm shadow-xl backdrop-blur-xl ring-1 ring-white/15 ${
            t.tone === "error" ? "bg-rose/90 text-cream" : "bg-walnut/85 text-cream"
          }`}>
          <span>{t.text}</span>
          <button type="button" onClick={() => dismiss(t.id)} className="-my-2 -mr-2 grid size-10 shrink-0 place-items-center text-cream/70 hover:text-cream" aria-label="Dismiss">✕</button>
        </div>
      ))}
    </div>
  );
}
