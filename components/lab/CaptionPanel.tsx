"use client";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale, Mode, Scene } from "@/lib/scenes";
import { IconButton } from "./primitives";

type CaptionPanelProps = {
  scene: Scene;
  locale: Locale;
  dict: Dictionary;
  mode: Mode;
  ai360Ready: boolean;
  open: boolean;
  onToggle: () => void;
  onPrevious: () => void;
  onNext: () => void;
  hasPrevious: boolean;
  hasNext: boolean;
};

export function CaptionPanel({
  scene,
  locale,
  dict,
  mode,
  ai360Ready,
  open,
  onToggle,
  onPrevious,
  onNext,
  hasPrevious,
  hasNext,
}: CaptionPanelProps) {
  const contentId = "scene-caption";
  const modeNote =
    mode === "ai360" && !ai360Ready
      ? dict.errors.ai360Missing
      : dict.view.modes[mode].note;

  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-0 z-30 sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[27rem]">
      <div className="border-t border-line bg-ink sm:rounded-xl sm:border sm:shadow-2xl">
        <p className="sr-only" aria-live="polite">
          {dict.caption.scene}: {scene.title[locale]}, {scene.dateLabel[locale]}
        </p>

        <div className="flex items-start gap-2 px-4 pb-3 pt-3">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={contentId}
            className="min-w-0 flex-1 text-left"
          >
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] uppercase tracking-[0.14em] text-accent">
              {scene.chapter[locale]}
              <span
                aria-hidden="true"
                className="h-1 w-1 rounded-full bg-accent/60"
              />
              {scene.dateLabel[locale]}
            </span>
            <span className="mt-1 flex items-center gap-2">
              <span className="truncate font-serif text-lg leading-snug text-paper sm:text-xl">
                {scene.title[locale]}
              </span>
              {open ? (
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
              ) : (
                <ChevronUp
                  className="h-4 w-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
              )}
            </span>
          </button>

          <div className="flex shrink-0 gap-1">
            <IconButton
              label={dict.caption.previous}
              onClick={onPrevious}
              disabled={!hasPrevious}
              className="h-9 w-9"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </IconButton>
            <IconButton
              label={dict.caption.next}
              onClick={onNext}
              disabled={!hasNext}
              className="h-9 w-9"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </IconButton>
          </div>
        </div>

        <div
          id={contentId}
          hidden={!open}
          className="max-h-[34vh] overflow-y-auto border-t border-line px-4 pb-4 pt-3 sm:max-h-[42vh]"
        >
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] uppercase tracking-[0.12em] text-muted">
            <span>
              {dict.caption.date}:{" "}
              <span className="normal-case tracking-normal text-paper-dim">
                {scene.dateLabel[locale]}
              </span>
            </span>
            <span>
              {dict.caption.credit}:{" "}
              <span className="normal-case tracking-normal text-paper-dim">
                {scene.credit[locale]}
              </span>
            </span>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-paper-dim">
            {scene.caption[locale]}
          </p>

          <p className="mt-3 border-l-2 border-accent/50 pl-3 text-xs leading-relaxed text-muted">
            {modeNote}
          </p>
        </div>
      </div>
    </div>
  );
}
