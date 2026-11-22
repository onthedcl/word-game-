import { useEffect, useRef } from 'react';

interface Props {
  open: boolean;
  title: string;
  onClose(): void;
  /** Can't be closed (no ×, Esc or tapping outside), e.g. signing in when it's required. */
  locked?: boolean;
  /** A big button at the bottom that closes it, e.g. "Back to the board". */
  done?: string;
  children: React.ReactNode;
}

export function Modal({ open, title, onClose, locked = false, done, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  // The browser's close event arrives after we close a dialog ourselves; only react to closes
  // the player started (Esc, back gesture), or it would also close whatever opened next.
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => locked && e.preventDefault()}
      onClose={() => {
        // A locked dialog closed anyway (some browsers let Esc through twice): put it back.
        if (locked && openRef.current) ref.current?.showModal();
        else if (openRef.current) onClose();
      }}
      onClick={(e) => !locked && e.target === ref.current && onClose()}
      className="m-auto max-h-[calc(100dvh-32px)] w-full max-w-[min(520px,calc(100vw-32px))] overflow-y-auto overscroll-contain rounded-2xl bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/40"
    >
      {/* The title and close button stay in view however long the content is. */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-surface px-5 pt-4 pb-2">
        <h2 className="text-xl font-extrabold">{title}</h2>
        {!locked && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 flex size-10 shrink-0 items-center justify-center rounded-full bg-bg text-2xl leading-none text-ink active:scale-95"
          >
            ×
          </button>
        )}
      </div>
      <div className="px-5 pt-1 pb-5">
        {open && children}
        {open && done && !locked && (
          <button type="button" onClick={onClose} className="mt-4 w-full rounded-xl bg-ink px-4 py-3 font-semibold text-bg active:scale-[.98]">
            {done}
          </button>
        )}
      </div>
    </dialog>
  );
}
