"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useState } from "react";

import type { ArchiveCatalogEntry } from "@/lib/archive-catalog";

const copy = {
  tr: {
    title: "Arşiv fotoğrafları",
    count: (count: number) => `${count} fotoğraf`,
    empty: "Bu konumda atanmış arşiv fotoğrafı yok.",
    close: "Kapat",
    back: "Galeriye dön",
    previous: "Önceki fotoğraf",
    next: "Sonraki fotoğraf",
    source: "Dosya",
    location: "Konum",
  },
  en: {
    title: "Archive photographs",
    count: (count: number) => `${count} ${count === 1 ? "photograph" : "photographs"}`,
    empty: "No archive photographs are assigned to this location.",
    close: "Close",
    back: "Back to gallery",
    previous: "Previous photograph",
    next: "Next photograph",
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
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const text = copy[language];
  const active = activeIndex === null ? null : photos[activeIndex] ?? null;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Warm the full-size images so a click opens instantly instead of waiting
    // for a 1–2 MB display.webp to download.
    const preloads = photos.slice(0, 24).flatMap((photo) => {
      const image = new Image();
      image.decoding = "async";
      image.src = photo.image;
      void image.decode?.().catch(() => {});

      const thumb = new Image();
      thumb.decoding = "async";
      thumb.src = photo.thumb;
      void thumb.decode?.().catch(() => {});

      return [image, thumb];
    });

    return () => {
      document.body.style.overflow = previousOverflow;
      preloads.length = 0;
    };
  }, [photos]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (activeIndex === null) {
          onClose();
        } else {
          setActiveIndex(null);
        }
        return;
      }

      if (activeIndex === null || photos.length === 0) {
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setActiveIndex((activeIndex - 1 + photos.length) % photos.length);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setActiveIndex((activeIndex + 1) % photos.length);
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeIndex, photos.length, onClose]);

  const move = (delta: number) => {
    if (photos.length === 0) return;
    setActiveIndex((current) => {
      if (current === null) return 0;
      return (current + delta + photos.length) % photos.length;
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="archive-gallery-title"
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-x-hidden bg-transparent p-3 sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex h-[94dvh] w-full max-w-[1700px] flex-col overflow-x-hidden text-paper">
        <header className="flex items-start gap-3 px-1 pb-3 sm:px-2">
          <div className="min-w-0 flex-1 [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/85 [text-shadow:0_1px_3px_rgba(0,0,0,1)]">
              {text.location}: {locationName}
            </p>
            <h2
              id="archive-gallery-title"
              className="mt-1 font-serif text-2xl leading-tight text-white sm:text-3xl"
            >
              {active ? active.title : text.title}
            </h2>
            <p className="mt-0.5 text-xs text-white/75">
              {active
                ? `${activeIndex! + 1} / ${photos.length} · ${active.sourceFile}`
                : text.count(photos.length)}
            </p>
          </div>

          {active ? (
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-black/45 px-3 text-xs text-white backdrop-blur-sm transition-colors hover:bg-black/65"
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
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          {active ? (
            <div className="relative flex h-full min-h-[55dvh] items-center justify-center">
              <button
                type="button"
                onClick={() => move(-1)}
                aria-label={text.previous}
                className="absolute left-0 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70 sm:left-2"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </button>

              {/* eslint-disable-next-line @next/next/no-img-element -- fixed archive derivative */}
              <img
                key={active.id}
                src={active.image}
                alt={active.title}
                decoding="async"
                className="max-h-[78dvh] w-auto max-w-[calc(100%-6.5rem)] rounded-sm object-contain shadow-2xl"
              />

              <button
                type="button"
                onClick={() => move(1)}
                aria-label={text.next}
                className="absolute right-0 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70 sm:right-2"
              >
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>
          ) : photos.length === 0 ? (
            <p className="rounded-lg bg-black/45 px-4 py-10 text-center text-sm text-white/80 backdrop-blur-sm">
              {text.empty}
            </p>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3 pb-4 sm:gap-4">
              {photos.map((photo, index) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className="group min-w-0 text-left"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- fixed archive derivative */}
                  <img
                    src={photo.thumb}
                    alt={photo.title}
                    loading="eager"
                    decoding="async"
                    className="aspect-[4/3] w-full rounded-sm object-cover shadow-lg transition-opacity duration-200 group-hover:opacity-90"
                  />
                  <span className="mt-1.5 block truncate text-xs text-white/85 [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] group-hover:text-white">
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
