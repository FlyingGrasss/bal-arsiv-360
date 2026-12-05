"use client";

import { Check, Copy, Move3d } from "lucide-react";

const copy = {
  tr: {
    toggle: "Yerleştirme modu",
    instruction:
      "Fotoğrafın görünmesini istediğiniz yöne dönün, ardından değerleri kopyalayın.",
    location: "Konum",
    values: "Yerleşim değerleri",
    copy: "Kopyala",
    copied: "Kopyalandı",
    empty: "Konum değerleri henüz hazır değil.",
  },
  en: {
    toggle: "Placement mode",
    instruction:
      "Turn to where the photograph should appear, then copy the values.",
    location: "Location",
    values: "Placement values",
    copy: "Copy",
    copied: "Copied",
    empty: "Placement values are not ready yet.",
  },
} as const;

export function PlacementHelper({
  enabled,
  language,
  locationIndex,
  locationName,
  snippet,
  copied,
  onToggle,
  onCopy,
}: {
  enabled: boolean;
  language: "tr" | "en";
  locationIndex: number;
  locationName: string;
  snippet: string | null;
  copied: boolean;
  onToggle: () => void;
  onCopy: () => void;
}) {
  const text = copy[language];

  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-30 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col items-start gap-2">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={enabled}
        className={[
          "pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors",
          enabled
            ? "border-accent/60 bg-accent/15 text-accent-strong"
            : "border-line bg-ink-soft/90 text-paper-dim hover:border-line-strong hover:text-paper",
        ].join(" ")}
      >
        <Move3d className="h-3.5 w-3.5" aria-hidden="true" />
        {text.toggle}
      </button>

      {enabled ? (
        <section
          aria-label={text.toggle}
          className="pointer-events-auto w-full rounded-lg border border-line bg-ink/95 p-2.5 shadow-xl backdrop-blur-sm"
        >
          <p className="text-[11px] leading-relaxed text-paper-dim">
            {text.instruction}
          </p>

          <p className="mt-1.5 text-[11px] font-medium text-paper">
            {text.location} {locationIndex}:{" "}
            <span className="font-normal text-paper-dim">{locationName}</span>
          </p>

          {snippet ? (
            <div className="mt-2">
              <span className="sr-only">{text.values}</span>
              <code className="block max-h-24 select-text overflow-auto whitespace-pre-wrap break-all rounded-md border border-line bg-ink-soft p-2 font-mono text-[10px] leading-relaxed text-paper-dim">
                {snippet}
              </code>

              <button
                type="button"
                onClick={onCopy}
                disabled={!snippet}
                className="mt-1.5 inline-flex h-7 items-center gap-1.5 rounded-md border border-line bg-ink-soft px-2 text-[10px] font-medium text-paper-dim transition-colors hover:border-line-strong hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copied ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                {copied ? text.copied : text.copy}
              </button>
            </div>
          ) : (
            <p className="mt-2 text-[10px] text-muted">{text.empty}</p>
          )}

          <span role="status" aria-live="polite" className="sr-only">
            {copied ? text.copied : ""}
          </span>
        </section>
      ) : null}
    </div>
  );
}
