"use client";

/* eslint-disable @next/next/no-img-element -- Archive derivatives are fixed-size thumbnails, not page images. */

import type { ArchivePhoto } from "@/content/archive-photos";

const copy = {
  tr: {
    label: "Bu konumdaki arşiv fotoğrafları",
    open: "Fotoğrafı aç",
  },
  en: {
    label: "Archive photographs at this location",
    open: "Open photograph",
  },
} as const;

export function ArchivePhotoStrip({
  photos,
  language,
  onSelect,
}: {
  photos: ArchivePhoto[];
  language: "tr" | "en";
  onSelect: (photo: ArchivePhoto) => void;
}) {
  const text = copy[language];

  if (photos.length === 0) {
    return null;
  }

  return (
    <div
      className="absolute bottom-16 right-4 z-30 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-1.5"
      role="group"
      aria-label={text.label}
    >
      {photos.map((photo) => (
        <button
          key={photo.id}
          type="button"
          onClick={() => onSelect(photo)}
          aria-label={`${text.open}: ${photo.title[language]}`}
          className="group flex items-center gap-2 rounded-lg border border-line bg-ink-soft/95 p-1 pr-2.5 text-left shadow-lg backdrop-blur-sm transition-colors hover:border-line-strong focus-visible:border-accent"
        >
          <img
            src={photo.image.replace(/display\.webp$/, "thumb.webp")}
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 rounded object-cover"
          />
          <span className="max-w-40 truncate text-[11px] font-medium text-paper-dim group-hover:text-paper">
            {photo.title[language]}
          </span>
        </button>
      ))}
    </div>
  );
}
