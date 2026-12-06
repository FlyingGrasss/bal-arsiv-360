"use client";

import { ChevronLeft, X } from "lucide-react";
import { useEffect, useState } from "react";

import type { ArchiveCatalogEntry } from "@/lib/archive-catalog";

const copy = {
  tr: {
    title: "Arşiv fotoğrafları",
    count: (count: number) => `${count} fotoğraf`,
    empty: "Bu konumda atanmış arşiv fotoğrafı yok.",
    close: "Kapat",
    back: "Galeriye dön",
    source: "Dosya",
    location: "Konum",
  },
  en: {
    title: "Archive photographs",
    count: (count: number) => `${count} ${count === 1 ? "photograph" : "photographs"}`,
    empty: "No archive photographs are assigned to this location.",
    close: "Close",
    back: "Back to gallery",
    source: "File",
    location: "Location",
  },
} as const;

export function ArchiveGalleryModal({
  photos,
  locationName,
  language,
  onClose,
}: {
  photos: ArchiveCatalogEntry[];
  locationName: string;
  language: "tr" | "en";
  onClose: () => void;
}) {
  const [active, setActive] = useState<ArchiveCatalogEntry | null>(null);
  const text = copy[language];

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (active) {
          setActive(null);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [active, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="archive-gallery-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-3 sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-line bg-ink text-paper shadow-2xl">
        <header className="flex items-start gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-accent-strong">
              {text.location}: {locationName}
            </p>
            <h2 id="archive-gallery-title" className="mt-1 font-serif text-xl leading-tight sm:text-2xl">
              {active ? active.title : text.title}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {active ? active.sourceFile : text.count(photos.length)}
            </p>
          </div>

          {active ? (
            <button
              type="button"
              onClick={() => setActive(null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-ink-soft px-3 text-xs text-paper-dim transition-colors hover:border-line-strong hover:text-paper"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              {text.back}
            </button>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            aria-label={text.close}
            autoFocus
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-ink-soft text-paper-dim transition-colors hover:border-line-strong hover:text-paper"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 overflow-y-auto">
          {active ? (
            <div className="flex flex-col items-center gap-4 p-4 sm:p-6">
              {/* eslint-disable-next-line @next/next/no-img-element -- fixed archive derivative */}
              <img
                src={active.image}
                alt={active.title}
                className="max-h-[62dvh] w-auto max-w-full rounded-md object-contain"
              />
              <p className="max-w-2xl text-center text-xs text-muted">
                {text.source}: {active.sourceFile}
              </p>
            </div>
          ) : photos.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-paper-dim sm:px-6">
              {text.empty}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 sm:p-5 lg:grid-cols-6">
              {photos.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setActive(photo)}
                  className="group overflow-hidden rounded-lg border border-line bg-ink-soft text-left transition-colors hover:border-line-strong"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- fixed archive derivative */}
                  <img
                    src={photo.thumb}
                    alt={photo.title}
                    className="aspect-[4/3] w-full object-cover transition-opacity group-hover:opacity-90"
                  />
                  <span className="block truncate px-2 py-1.5 text-[11px] text-paper-dim group-hover:text-paper">
                    {photo.title}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
