"use client";
/* eslint-disable @next/next/no-img-element -- Archive thumbnails use native images intentionally. */

import type { Dictionary } from "@/lib/i18n";
import type { Locale, Scene } from "@/lib/scenes";
import { cn } from "./primitives";

type SceneStripProps = {
  scenes: Scene[];
  currentId: string;
  locale: Locale;
  dict: Dictionary;
  onSelect: (id: string) => void;
};

export function SceneStrip({
  scenes,
  currentId,
  locale,
  dict,
  onSelect,
}: SceneStripProps) {
  const currentIndex = scenes.findIndex((scene) => scene.id === currentId);

  return (
    <section
      aria-label={dict.caption.scenes}
      className="border-t border-line bg-ink pb-safe"
    >
      <div className="flex items-center justify-between px-3 pt-2 sm:px-5">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
          {dict.caption.scenes}
        </h2>
        <p className="text-[10px] tabular-nums text-muted">
          {String(currentIndex + 1).padStart(2, "0")} /{" "}
          {String(scenes.length).padStart(2, "0")}
        </p>
      </div>

      <div className="scene-strip flex gap-2 overflow-x-auto px-3 pb-2 pt-1.5 sm:px-5">
        {scenes.map((scene) => {
          const active = scene.id === currentId;
          return (
            <button
              key={scene.id}
              type="button"
              aria-pressed={active}
              aria-label={`${scene.title[locale]} — ${scene.dateLabel[locale]}`}
              onClick={() => onSelect(scene.id)}
              className={cn(
                "group w-[5.5rem] shrink-0 overflow-hidden rounded-md border bg-ink-soft text-left transition-colors sm:w-24",
                active
                  ? "border-accent"
                  : "border-line hover:border-line-strong",
              )}
            >
              <span className="block overflow-hidden">
                <img
                  src={scene.thumb}
                  alt=""
                  width={160}
                  height={100}
                  loading="lazy"
                  className="h-12 w-full object-cover transition-opacity group-hover:opacity-90 sm:h-14"
                />
              </span>
              <span
                className={cn(
                  "block truncate px-1.5 py-1 text-[10px] leading-tight",
                  active ? "text-paper" : "text-paper-dim",
                )}
              >
                {scene.title[locale]}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
