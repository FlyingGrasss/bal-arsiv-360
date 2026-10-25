"use client";

import { Info } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/scenes";
import { Button, cn } from "./primitives";

type HeaderProps = {
  dict: Dictionary;
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  onOpenMethod: () => void;
};

export function Header({
  dict,
  locale,
  onLocaleChange,
  onOpenMethod,
}: HeaderProps) {
  return (
    <header className="flex items-center justify-between gap-3 border-b border-line bg-ink px-3 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-ink-soft font-serif text-[12px] font-semibold tracking-wide text-accent"
        >
          BAL
        </div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold tracking-wide text-paper sm:text-sm">
            {dict.brand} <span className="text-muted">·</span>{" "}
            {dict.brandSuffix}
          </p>
          <p className="hidden truncate text-[10px] text-muted sm:block">
            {dict.kicker}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <div
          role="group"
          aria-label={dict.language}
          className="flex items-center gap-0.5 rounded-lg border border-line bg-ink-soft p-0.5"
        >
          <button
            type="button"
            aria-label={dict.turkish}
            aria-pressed={locale === "tr"}
            onClick={() => onLocaleChange("tr")}
            className={cn(
              "h-8 rounded-md px-2 text-[11px] font-semibold tracking-wide transition-colors",
              locale === "tr"
                ? "bg-paper text-ink"
                : "text-muted hover:text-paper",
            )}
          >
            TR
          </button>
          <button
            type="button"
            aria-label={dict.english}
            aria-pressed={locale === "en"}
            onClick={() => onLocaleChange("en")}
            className={cn(
              "h-8 rounded-md px-2 text-[11px] font-semibold tracking-wide transition-colors",
              locale === "en"
                ? "bg-paper text-ink"
                : "text-muted hover:text-paper",
            )}
          >
            EN
          </button>
        </div>

        <Button
          variant="ghost"
          onClick={onOpenMethod}
          aria-label={dict.method}
          className="h-9 px-2 sm:px-3"
        >
          <Info className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{dict.method}</span>
        </Button>
      </div>
    </header>
  );
}
