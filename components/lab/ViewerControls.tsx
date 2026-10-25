"use client";

import {
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  Smartphone,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { IconButton } from "./primitives";

type MotionControl = {
  supported: boolean;
  active: boolean;
  pending: boolean;
  onToggle: () => void;
};

type ViewerControlsProps = {
  dict: Dictionary;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  fit?: "contain" | "cover";
  onFit?: () => void;
  motion?: MotionControl;
};

export function ViewerControls({
  dict,
  onZoomIn,
  onZoomOut,
  onReset,
  fit,
  onFit,
  motion,
}: ViewerControlsProps) {
  return (
    <div
      role="group"
      aria-label={dict.view.label}
      className="pointer-events-auto absolute right-3 top-3 z-30 flex max-h-[calc(100%-1.5rem)] flex-col items-end gap-2 overflow-y-auto pb-1 pl-1 pr-0.5"
    >
      <div className="flex flex-col gap-2">
        <IconButton label={dict.controls.zoomIn} onClick={onZoomIn}>
          <ZoomIn className="h-4 w-4" aria-hidden="true" />
        </IconButton>
        <IconButton label={dict.controls.zoomOut} onClick={onZoomOut}>
          <ZoomOut className="h-4 w-4" aria-hidden="true" />
        </IconButton>

        {onFit ? (
          <IconButton
            label={fit === "contain" ? dict.controls.fill : dict.controls.fit}
            onClick={onFit}
          >
            {fit === "contain" ? (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            )}
          </IconButton>
        ) : null}

        {motion ? (
          <IconButton
            label={
              motion.active ? dict.controls.motionOff : dict.controls.motionOn
            }
            active={motion.active}
            disabled={!motion.supported || motion.pending}
            aria-busy={motion.pending}
            onClick={motion.onToggle}
          >
            {motion.pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Smartphone className="h-4 w-4" aria-hidden="true" />
            )}
          </IconButton>
        ) : null}

        <IconButton label={dict.controls.reset} onClick={onReset}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        </IconButton>
      </div>
    </div>
  );
}
