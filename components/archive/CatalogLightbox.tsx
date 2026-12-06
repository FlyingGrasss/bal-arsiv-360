"use client";

/* eslint-disable @next/next/no-img-element -- The lightbox shows the fixed archive derivative, not a responsive page image. */

import { X } from "lucide-react";
import { useEffect, useId, useRef, type MouseEvent } from "react";

import type { ArchiveCatalogEntry } from "@/lib/archive-catalog";

export function CatalogLightbox({
  entry,
  locationName,
  onClose,
}: {
  entry: ArchiveCatalogEntry;
  locationName: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) dialog.showModal();
    closeRef.current?.focus();

    const handleClose = () => onCloseRef.current();
    dialog.addEventListener("close", handleClose);

    return () => {
      // Removing the dialog closes the top layer; a close() call here could
      // queue a close event that StrictMode's remount catches.
      dialog.removeEventListener("close", handleClose);
    };
  }, []);

  useEffect(() => {
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
    };
  }, []);

  const requestClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
      return;
    }
    onCloseRef.current();
  };

  const handleBackdropClick = (event: MouseEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) requestClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={handleBackdropClick}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-paper"
    >
      <div
        onClick={handleBackdropClick}
        className="flex h-full w-full items-center justify-center p-3 sm:p-5"
      >
        <div className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-line bg-ink shadow-2xl">
          <header className="flex items-start gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] text-accent-strong">
                Arşiv fotoğrafı
              </span>
              <h2
                id={titleId}
                className="mt-1.5 truncate font-serif text-lg leading-tight text-paper sm:text-xl"
              >
                {entry.title}
              </h2>
              <p className="mt-1 text-xs text-muted">
                Konum:{" "}
                <span className="text-paper-dim">{locationName}</span>
              </p>
            </div>

            <button
              ref={closeRef}
              type="button"
              onClick={requestClose}
              aria-label="Kapat"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-ink-soft text-paper-dim transition-colors hover:border-line-strong hover:text-paper"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div className="min-h-0 overflow-y-auto">
            <div className="flex justify-center bg-black/50">
              <img
                src={entry.image}
                alt={`${entry.title} — ${locationName}`}
                width={entry.width}
                height={entry.height}
                style={{ aspectRatio: entry.aspect }}
                className="max-h-[68dvh] w-auto max-w-full object-contain"
                decoding="async"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-xs text-muted sm:px-5">
              <p>
                <span className="font-medium uppercase tracking-[0.12em]">
                  Kaynak dosya
                </span>
                {": "}
                <span className="break-all font-mono text-[11px] text-paper-dim">
                  {entry.sourceFile}
                </span>
              </p>
              <p className="shrink-0">
                <span className="font-medium uppercase tracking-[0.12em]">
                  Konum
                </span>
                {": "}
                <span className="text-paper-dim">{locationName}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
