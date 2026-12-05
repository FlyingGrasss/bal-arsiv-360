"use client";

import { Image as ImageIcon } from "lucide-react";

const copy = {
  tr: {
    label: "Arşiv",
    photoCount: (count: number) => `${count} fotoğraf`,
    toggle: "Arşiv fotoğraflarını göster",
  },
  en: {
    label: "Archive",
    photoCount: (count: number) =>
      `${count} ${count === 1 ? "photograph" : "photographs"}`,
    toggle: "Show archive photographs",
  },
} as const;

export function ArchiveControls({
  visible,
  count,
  language,
  onToggle,
}: {
  visible: boolean;
  count: number;
  language: "tr" | "en";
  onToggle: () => void;
}) {
  const text = copy[language];

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={visible}
      aria-label={`${text.toggle}: ${text.photoCount(count)}`}
      className={[
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors backdrop-blur-sm",
        visible
          ? "border-white/80 bg-white/95 text-gray-900"
          : "border-white/25 bg-black/45 text-white/85 hover:bg-black/60",
      ].join(" ")}
    >
      <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{text.label}</span>
      <span
        aria-hidden="true"
        className={[
          "min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] leading-none tabular-nums",
          visible
            ? "bg-gray-900 text-white"
            : "border border-white/20 bg-white/10 text-white/80",
        ].join(" ")}
      >
        {count}
      </span>
    </button>
  );
}
