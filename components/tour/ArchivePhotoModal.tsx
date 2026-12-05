"use client";
/* eslint-disable @next/next/no-img-element -- The modal shows the fixed archive derivative, not a responsive page image. */

import { X } from "lucide-react";
import { useEffect, useId, useRef, type MouseEvent } from "react";
import type { ArchivePhoto } from "@/content/archive-photos";

const copy = {
  tr: {
    badge: "Arşiv fotoğrafı",
    close: "Kapat",
    location: "Konum",
    credit: "Kaynak",
    disclaimer:
      "360° çevre günümüze aittir; bu fotoğraf arşivsel bir kayıttır.",
  },
  en: {
    badge: "Archive photograph",
    close: "Close",
    location: "Location",
    credit: "Credit",
    disclaimer:
      "The 360° surroundings are modern; this photograph is an archival record.",
  },
} as const;

export function ArchivePhotoModal({
  photo,
  locationName,
  language,
  onClose,
}: {
  photo: ArchivePhoto;
  locationName: string;
  language: "tr" | "en";
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const noteId = useId();
  const text = copy[language];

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
      // Removing the dialog element closes the top layer. Calling close()
      // here would queue a close event that StrictMode's remount could catch.
      dialog.removeEventListener("close", handleClose);
    };
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousCursor = document.body.style.cursor;
    document.body.style.overflow = "hidden";
    document.body.style.cursor = "";

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.cursor = previousCursor;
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
      aria-labelledby={titleId}
      aria-describedby={noteId}
      onClick={handleBackdropClick}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-paper"
    >
      <div
        onClick={handleBackdropClick}
        className="flex h-full w-full items-center justify-center p-3 sm:p-5"
      >
        <div className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-line bg-ink shadow-2xl">
          <header className="flex items-start gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] text-accent-strong">
                {text.badge}
              </span>
              <h2
                id={titleId}
                className="mt-1.5 truncate font-serif text-lg leading-tight text-paper sm:text-xl"
              >
                {photo.title[language]}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                <span className="font-medium text-accent-strong">
                  {photo.year}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {text.location}: {locationName}
                </span>
              </p>
            </div>

            <button
              ref={closeRef}
              type="button"
              onClick={requestClose}
              aria-label={text.close}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-ink-soft text-paper-dim transition-colors hover:border-line-strong hover:text-paper"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>

          <div className="min-h-0 overflow-y-auto">
            <div className="flex justify-center bg-black/40">
              <img
                src={photo.image}
                alt={`${photo.title[language]} — ${photo.year}`}
                style={{ aspectRatio: photo.aspect }}
                className="max-h-[52dvh] w-auto max-w-full object-contain"
              />
            </div>

            <div className="space-y-3 p-4 sm:p-5">
              <p
                id={noteId}
                className="text-sm leading-relaxed text-paper-dim"
              >
                {photo.note[language]}
              </p>

              {photo.credit ? (
                <p className="text-xs text-muted">
                  <span className="font-medium uppercase tracking-[0.12em]">
                    {text.credit}
                  </span>
                  {": "}
                  <span className="text-paper-dim">
                    {photo.credit[language]}
                  </span>
                </p>
              ) : null}

              <p className="rounded-md border border-line bg-ink-soft px-3 py-2 text-[11px] leading-relaxed text-muted">
                {text.disclaimer}
              </p>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
