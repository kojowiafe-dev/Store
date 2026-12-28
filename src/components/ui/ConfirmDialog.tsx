'use client';

import React, { useId, useLayoutEffect, useRef, useState, useTransition } from 'react';
import { Trash2 } from 'lucide-react';

interface ConfirmDialogProps {
  title: string;
  children: React.ReactNode;
  confirmLabel: string;
  pendingLabel: string;
  /** Does the work. Return an error message to keep the popup open and show it. */
  onConfirm: () => Promise<string | null>;
  /** Defaults to a bin; pass another when nothing is being deleted. */
  icon?: React.ComponentType<{ className?: string }>;
  /** Optional input under the text. Mark it data-autofocus to start there. */
  field?: React.ReactNode;
  confirmDisabled?: boolean;
  onClose: () => void;
}

/**
 * Popup that asks before a destructive action. Render it only while open:
 *   {open && <ConfirmDialog ... onClose={() => setOpen(false)} />}
 *
 * Built on the native <dialog>: showModal() traps focus, blocks the page
 * behind it and draws above everything, with no portal or z-index. Errors are
 * shown inside the popup because a toast would sit underneath it.
 */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  pendingLabel,
  onConfirm,
  icon: Icon = Trash2,
  field,
  confirmDisabled = false,
  onClose,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const bodyId = useId();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    // Start on the input if there is one, otherwise on Cancel, so a stray
    // Enter never deletes anything.
    (dialog?.querySelector<HTMLElement>('[data-autofocus]') ?? cancelRef.current)?.focus();
    // Closing before React removes it hands focus back to the opening button.
    return () => dialog?.close();
  }, []);

  const requestClose = () => {
    if (!isPending) onClose();
  };

  const handleConfirm = () => {
    setError(null);
    startTransition(async () => {
      try {
        const message = await onConfirm();
        if (message) setError(message);
        else onClose();
      } catch {
        setError('Something went wrong. Check your connection and try again.');
      }
    });
  };

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onCancel={(e) => {
        // Esc: let React state close it, and ignore it mid-action.
        e.preventDefault();
        requestClose();
      }}
      onClose={() => {
        // The browser can force a close (e.g. Esc twice): keep state in step.
        if (!dialogRef.current?.open) onClose();
      }}
      onClick={(e) => {
        // The panel fills the dialog, so a click on the dialog is the backdrop.
        if (e.target === dialogRef.current) requestClose();
      }}
      className="!m-auto w-[calc(100%-2rem)] max-w-md whitespace-normal rounded-3xl border border-line bg-surface p-0 text-left text-ink shadow-float backdrop:bg-black/50 backdrop:backdrop-blur-sm open:animate-scale-in"
    >
      <div className="p-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 id={titleId} className="mt-4 font-display text-xl font-bold tracking-tight">
          {title}
        </h2>
        <div id={bodyId} className="mt-2 break-words text-sm leading-relaxed text-ink-muted">
          {children}
        </div>
        {field && <div className="mt-4">{field}</div>}
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300"
          >
            {error}
          </p>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            disabled={isPending}
            onClick={requestClose}
            className="btn-secondary rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending || confirmDisabled}
            onClick={handleConfirm}
            className="rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
          >
            {isPending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
