"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Dictionary } from "@/lib/i18n";
import { IconButton } from "./primitives";

type IntroDialogProps = {
  open: boolean;
  onClose: () => void;
  dict: Dictionary;
};

export function IntroDialog({ open, onClose, dict }: IntroDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => startRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="intro-title"
      aria-describedby="intro-lead"
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(44rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-line bg-ink-soft p-0 text-paper shadow-2xl"
    >
      <div className="relative p-5 sm:p-7">
        <IconButton
          label={dict.close}
          onClick={onClose}
          className="absolute right-3 top-3 h-9 w-9"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </IconButton>

        <div className="pr-10">
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-accent">
            {dict.intro.eyebrow}
          </p>
          <h2
            id="intro-title"
            className="mt-3 max-w-[30rem] font-serif text-3xl leading-[1.08] text-paper sm:text-4xl"
          >
            {dict.intro.title}
          </h2>
          <p
            id="intro-lead"
            className="mt-3 max-w-[36rem] text-sm leading-relaxed text-paper-dim"
          >
            {dict.intro.lead}
          </p>
        </div>

        <ol className="mt-6 list-none space-y-4 p-0">
          {dict.intro.modes.map((mode, index) => (
            <li key={mode.title} className="border-t border-line pt-4">
              <div className="flex gap-3">
                <span className="font-serif text-sm tabular-nums text-accent">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-paper">
                    {mode.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {mode.text}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-6 space-y-2 border-t border-line pt-4 text-[11px] leading-relaxed text-muted">
          <p>{dict.intro.note}</p>
          <p>{dict.intro.rights}</p>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] uppercase tracking-[0.16em] text-muted">
            {dict.prototype}
          </p>
          <button
            ref={startRef}
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-paper px-4 text-sm font-medium text-ink transition-colors hover:bg-white sm:w-auto"
          >
            {dict.start}
          </button>
        </div>
      </div>
    </dialog>
  );
}
