"use client";

import { ReactNode, useEffect, useRef } from "react";

/**
 * Uses the native <dialog> element so focus trapping, Escape handling and
 * inertness come from the platform rather than hand-written ARIA.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    // Fires for Escape and for close(), so state stays in sync either way.
    const handleClose = () => onClose();
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-title"
      onMouseDown={(event) => {
        // Clicking the backdrop (the dialog element itself) dismisses.
        if (event.target === ref.current) onClose();
      }}
      className={
        "m-auto w-[min(28rem,calc(100vw-2rem))] rounded-(--radius-surface) " +
        "bg-ink-900 p-6 text-ink-100 backdrop:bg-ink-950/70 " +
        "shadow-[0_0_0_1px_var(--hairline-strong),0_24px_48px_-12px_var(--shadow-deep)]"
      }
    >
      <h2 id="modal-title" className="text-base font-semibold tracking-tight">
        {title}
      </h2>
      {description && (
        <p className="mt-1 text-[13px] text-ink-400">{description}</p>
      )}
      <div className="mt-5">{children}</div>
    </dialog>
  );
}
