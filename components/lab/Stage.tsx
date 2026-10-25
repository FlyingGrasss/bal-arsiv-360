"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale, Mode, Scene } from "@/lib/scenes";
import { CaptionPanel } from "./CaptionPanel";
import { FlatViewer } from "./FlatViewer";
import { Badge } from "./primitives";

const PanoramaViewer = dynamic(
  () =>
    import("./PanoramaViewer").then((module) => module.PanoramaViewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-ink">
        <div
          aria-hidden="true"
          className="h-6 w-6 animate-spin rounded-full border-2 border-line-strong border-t-accent"
        />
      </div>
    ),
  },
);

type StageProps = {
  scene: Scene;
  mode: Mode;
  locale: Locale;
  dict: Dictionary;
  onFallback: () => void;
  onPrevious: () => void;
  onNext: () => void;
  hasPrevious: boolean;
  hasNext: boolean;
};

export function Stage({
  scene,
  mode,
  locale,
  dict,
  onFallback,
  onPrevious,
  onNext,
  hasPrevious,
  hasNext,
}: StageProps) {
  const [captionOpen, setCaptionOpen] = useState(true);
  const ai360Ready = Boolean(scene.ai360);
  const viewerMode = mode === "ai360" && ai360Ready ? "ai360" : "portal";
  const badge =
    mode === "ai360" && !ai360Ready
      ? dict.view.modes.ai360.pendingBadge
      : dict.view.modes[mode].badge;

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      <div key={`${scene.id}-${mode}`} className="absolute inset-0">
        {mode === "exhibit" ? (
          <FlatViewer scene={scene} locale={locale} dict={dict} />
        ) : (
          <PanoramaViewer
            scene={scene}
            mode={viewerMode}
            locale={locale}
            dict={dict}
            onFallback={onFallback}
          />
        )}
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_0_120px_rgba(0,0,0,0.52)]"
      />

      <div className="pointer-events-none absolute left-3 top-3 z-20">
        <Badge>{badge}</Badge>
      </div>

      {mode === "ai360" && !ai360Ready ? (
        <div
          role="status"
          className="pointer-events-none absolute left-1/2 top-16 z-30 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 sm:top-3"
        >
          <p className="rounded-lg border border-line bg-ink p-3 text-xs leading-relaxed text-paper-dim shadow-xl">
            {dict.errors.ai360Missing}
          </p>
        </div>
      ) : null}

      <CaptionPanel
        scene={scene}
        locale={locale}
        dict={dict}
        mode={mode}
        ai360Ready={ai360Ready}
        open={captionOpen}
        onToggle={() => setCaptionOpen((previous) => !previous)}
        onPrevious={onPrevious}
        onNext={onNext}
        hasPrevious={hasPrevious}
        hasNext={hasNext}
      />
    </div>
  );
}
