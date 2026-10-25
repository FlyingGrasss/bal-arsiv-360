"use client";

import { Image as ImageIcon, Orbit, Sparkles } from "lucide-react";
import type { KeyboardEvent } from "react";
import type { Dictionary } from "@/lib/i18n";
import { modes, type Mode } from "@/lib/scenes";
import { cn } from "./primitives";

const icons = {
  exhibit: ImageIcon,
  portal: Orbit,
  ai360: Sparkles,
} as const;

type ModeTabsProps = {
  dict: Dictionary;
  mode: Mode;
  onChange: (mode: Mode) => void;
};

export function ModeTabs({ dict, mode, onChange }: ModeTabsProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;

    event.preventDefault();
    const currentIndex = modes.findIndex((item) => item.id === mode);
    let nextIndex = currentIndex;

    if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + modes.length) % modes.length;
    } else if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % modes.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = modes.length - 1;
    }

    onChange(modes[nextIndex].id);
    const tabs = event.currentTarget.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]',
    );
    tabs[nextIndex]?.focus();
  };

  return (
    <div className="border-b border-line bg-ink px-2 sm:px-4">
      <div
        role="tablist"
        aria-label={dict.view.label}
        onKeyDown={handleKeyDown}
        className="flex items-stretch gap-1"
      >
        {modes.map((item) => {
          const active = item.id === mode;
          const Icon = icons[item.id];
          return (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="viewer-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(item.id)}
              className={cn(
                "relative flex min-w-0 flex-1 items-center justify-center gap-1.5 px-2 py-2.5 text-xs font-medium transition-colors sm:flex-none sm:gap-2 sm:px-3 sm:text-sm",
                active ? "text-paper" : "text-muted hover:text-paper-dim",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {dict.view.modes[item.id].label}
              </span>
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-accent sm:inset-x-3"
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
