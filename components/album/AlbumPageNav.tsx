"use client";

import { useState } from "react";
import { ChevronFirst, ChevronLast, Sparkles } from "lucide-react";

const iconButton =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent";

/** Jump controls under the book: ends, slider, typed page number, newest upload. */
export function AlbumPageNav({
  current,
  total,
  newestIndex,
  onJump,
  onClose,
}: {
  /** Zero-based index; `total` itself is the closing page. */
  current: number;
  total: number;
  newestIndex: number | null;
  onJump: (index: number) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shownPage = Math.min(current + 1, total);

  const commit = () => {
    const page = Number.parseInt(draft ?? "", 10);
    setDraft(null);
    if (Number.isFinite(page)) onJump(Math.min(Math.max(page, 1), total) - 1);
  };

  return (
    <nav
      aria-label="Albüm sayfaları"
      className="relative z-40 mx-auto flex w-full max-w-4xl shrink-0 flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-3 pt-2 text-xs text-white/80"
    >
      <div className="flex w-full items-center gap-2 sm:w-auto sm:flex-1">
        <button
          type="button"
          onClick={() => onJump(0)}
          disabled={current === 0}
          aria-label="İlk sayfa"
          className={iconButton}
        >
          <ChevronFirst className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          type="range"
          min={0}
          max={total}
          value={Math.min(current, total)}
          onChange={(event) => onJump(Number(event.target.value))}
          aria-label="Sayfaya kaydır"
          aria-valuetext={`${shownPage}. sayfa`}
          className="h-9 min-w-0 flex-1 cursor-pointer accent-accent"
        />
        <button
          type="button"
          onClick={() => onJump(total)}
          disabled={current >= total - 1}
          aria-label="Son sayfa"
          className={iconButton}
        >
          <ChevronLast className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          commit();
        }}
        className="flex items-center gap-1.5"
      >
        {/* 16px text keeps iOS from zooming in on focus. */}
        <input
          type="text"
          inputMode="numeric"
          enterKeyHint="go"
          autoComplete="off"
          aria-label="Sayfa numarası"
          value={draft ?? String(shownPage)}
          onFocus={(event) => event.target.select()}
          onChange={(event) => setDraft(event.target.value.replace(/\D/g, "").slice(0, 4))}
          onBlur={commit}
          className="h-9 w-12 rounded-lg border border-white/20 bg-black/40 text-center text-base text-white"
        />
        <span>/ {total}</span>
      </form>

      {newestIndex !== null && (
        <button
          type="button"
          onClick={() => onJump(newestIndex)}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-3 font-medium text-ink transition-colors hover:bg-accent-strong"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          En yeni
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        className="h-9 rounded-full border border-white/20 px-3 transition-colors hover:bg-white/10 hover:text-white"
      >
        Kapağı kapat
      </button>
    </nav>
  );
}
