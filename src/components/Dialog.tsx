"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** Native <dialog>: focus trap, Esc to close and inert background come for free. */
export default function Dialog({ open, onClose, title, children }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref} onClose={onClose} aria-label={title}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-auto max-h-[85dvh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-[1.75rem] border border-brass-soft bg-paper p-0 text-walnut shadow-2xl"
    >
      {open && (
        <div className="p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className="icon-btn -mr-2 -mt-1">✕</button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
