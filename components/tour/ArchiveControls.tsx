"use client";

import { Images } from "lucide-react";

const copy = {
  tr: {
    label: "Arşiv",
    open: "Arşiv fotoğraflarını aç",
    count: (count: number) => `${count} fotoğraf`,
  },
  en: {
    label: "Archive",
    open: "Open archive photographs",
    count: (count: number) =>
      `${count} ${count === 1 ? "photograph" : "photographs"}`,
  },
} as const;

export function ArchiveControls({
  count,
  language,
  onOpen,
}: {
  count: number;
  language: "tr" | "en";
  onOpen: () => void;
}) {
  const text = copy[language];

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${text.open}: ${text.count(count)}`}
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/80 bg-white/95 px-2.5 text-[11px] font-medium text-gray-900 shadow-md backdrop-blur-sm transition-colors hover:bg-white"
    >
      <Images className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{text.label}</span>
      <span
        aria-hidden="true"
        className="min-w-5 rounded-full bg-gray-900 px-1.5 py-0.5 text-center text-[10px] leading-none tabular-nums text-white"
      >
        {count}
      </span>
    </button>
  );
}
