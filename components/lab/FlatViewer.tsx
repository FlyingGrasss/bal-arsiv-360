"use client";
/* eslint-disable @next/next/no-img-element -- Archive derivatives use native srcSet intentionally. */

import { Loader2 } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale, Scene } from "@/lib/scenes";
import { cn } from "./primitives";
import { ViewerControls } from "./ViewerControls";

type FlatViewerProps = {
  scene: Scene;
  locale: Locale;
  dict: Dictionary;
};

type Point = { x: number; y: number };
type Offset = { x: number; y: number };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function distanceBetween(points: Map<number, Point>): number {
  const [first, second] = [...points.values()];
  if (!first || !second) return 0;
  return Math.hypot(second.x - first.x, second.y - first.y);
}

export function FlatViewer({ scene, locale, dict }: FlatViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointersRef = useRef(new Map<number, Point>());
  const dragRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const pinchRef = useRef<{ startDistance: number; startScale: number } | null>(
    null,
  );

  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [fit, setFit] = useState<"contain" | "cover">("contain");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const baseScale =
    viewport.width > 0 && viewport.height > 0
      ? fit === "cover"
        ? Math.max(viewport.width / scene.width, viewport.height / scene.height)
        : Math.min(viewport.width / scene.width, viewport.height / scene.height)
      : 0;
  const displayWidth = scene.width * baseScale * scale;
  const displayHeight = scene.height * baseScale * scale;
  const maxOffsetX = Math.max(0, (displayWidth - viewport.width) / 2);
  const maxOffsetY = Math.max(0, (displayHeight - viewport.height) / 2);
  const renderedX = clamp(offset.x, -maxOffsetX, maxOffsetX);
  const renderedY = clamp(offset.y, -maxOffsetY, maxOffsetY);

  const clampOffset = (value: Offset, width: number, height: number): Offset => {
    const maxX = Math.max(0, (width - viewport.width) / 2);
    const maxY = Math.max(0, (height - viewport.height) / 2);
    return {
      x: clamp(value.x, -maxX, maxX),
      y: clamp(value.y, -maxY, maxY),
    };
  };

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const update = () => {
      setViewport({ width: element.clientWidth, height: element.clientHeight });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      setScale((previous) =>
        clamp(previous * Math.exp(-event.deltaY * 0.0015), 1, 5),
      );
    };

    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  const isControlTarget = (target: EventTarget | null): boolean =>
    target instanceof Element &&
    Boolean(target.closest("button, input, a, [role='button']"));

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isControlTarget(event.target)) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (pointersRef.current.size === 1) {
      dragRef.current = {
        startX: event.clientX,
        startY: event.clientY,
        originX: offset.x,
        originY: offset.y,
      };
      pinchRef.current = null;
    } else if (pointersRef.current.size === 2) {
      dragRef.current = null;
      pinchRef.current = {
        startDistance: distanceBetween(pointersRef.current),
        startScale: scale,
      };
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (pointersRef.current.size >= 2 && pinchRef.current) {
      const distance = distanceBetween(pointersRef.current);
      if (pinchRef.current.startDistance > 0) {
        setScale(
          clamp(
            pinchRef.current.startScale *
              (distance / pinchRef.current.startDistance),
            1,
            5,
          ),
        );
      }
      return;
    }

    if (!dragRef.current) return;

    setOffset(
      clampOffset(
        {
          x:
            dragRef.current.originX +
            (event.clientX - dragRef.current.startX),
          y:
            dragRef.current.originY +
            (event.clientY - dragRef.current.startY),
        },
        displayWidth,
        displayHeight,
      ),
    );
  };

  const finishPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (pointersRef.current.size === 0) {
      dragRef.current = null;
      pinchRef.current = null;
      return;
    }

    if (pointersRef.current.size === 1) {
      const remaining = [...pointersRef.current.values()][0];
      dragRef.current = {
        startX: remaining.x,
        startY: remaining.y,
        originX: offset.x,
        originY: offset.y,
      };
      pinchRef.current = null;
    }
  };

  const zoomBy = (delta: number) => {
    setScale((previous) => clamp(previous + delta, 1, 5));
  };

  const reset = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const toggleFit = () => {
    setFit((previous) => (previous === "contain" ? "cover" : "contain"));
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = 48;
    switch (event.key) {
      case "ArrowLeft":
        setOffset((previous) =>
          clampOffset(
            { x: previous.x + step, y: previous.y },
            displayWidth,
            displayHeight,
          ),
        );
        break;
      case "ArrowRight":
        setOffset((previous) =>
          clampOffset(
            { x: previous.x - step, y: previous.y },
            displayWidth,
            displayHeight,
          ),
        );
        break;
      case "ArrowUp":
        setOffset((previous) =>
          clampOffset(
            { x: previous.x, y: previous.y + step },
            displayWidth,
            displayHeight,
          ),
        );
        break;
      case "ArrowDown":
        setOffset((previous) =>
          clampOffset(
            { x: previous.x, y: previous.y - step },
            displayWidth,
            displayHeight,
          ),
        );
        break;
      case "+":
      case "=":
        zoomBy(0.25);
        break;
      case "-":
      case "_":
        zoomBy(-0.25);
        break;
      case "0":
        reset();
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return (
    <div
      ref={containerRef}
      role="region"
      tabIndex={0}
      aria-label={`${scene.title[locale]} — ${dict.view.modes.exhibit.label}`}
      aria-describedby="flat-instructions"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
      onKeyDown={onKeyDown}
      onDoubleClick={(event) => {
        if (isControlTarget(event.target)) return;
        if (scale > 1) {
          reset();
        } else {
          setScale(2.5);
        }
      }}
      className="viewer-surface relative h-full w-full overflow-hidden bg-ink"
    >
      <p id="flat-instructions" className="sr-only">
        {dict.controls.flatHint} {dict.controls.keyboardHint}
      </p>

      <div
        aria-hidden="true"
        className="absolute inset-0 scale-110 bg-cover bg-center opacity-25 blur-2xl"
        style={{ backgroundImage: `url(${scene.blurDataURL})` }}
      />

      {baseScale > 0 ? (
        <div
          className="absolute left-1/2 top-1/2 will-change-transform"
          style={{
            width: displayWidth,
            height: displayHeight,
            transform: `translate(-50%, -50%) translate3d(${renderedX}px, ${renderedY}px, 0)`,
          }}
        >
          <img
            key={`${scene.id}-${reloadKey}`}
            src={scene.preview}
            srcSet={`${scene.preview} 960w, ${scene.image} 1600w`}
            sizes="100vw"
            alt={`${scene.title[locale]} — ${scene.dateLabel[locale]}. ${scene.caption[locale]}`}
            width={scene.width}
            height={scene.height}
            draggable={false}
            onLoad={() => setLoaded(true)}
            onError={() => {
              setError(true);
              setLoaded(false);
            }}
            className={cn(
              "h-full w-full select-none object-cover transition-opacity duration-500",
              loaded ? "opacity-100" : "opacity-0",
            )}
          />
        </div>
      ) : null}

      {!loaded && !error ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex items-center gap-2 rounded-lg border border-line bg-ink px-3 py-2 text-xs text-paper-dim">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {dict.loading}
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-sm rounded-xl border border-line bg-ink p-4 text-center">
            <p className="text-sm font-medium text-paper">{dict.errors.image}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {dict.errors.imageHelp}
            </p>
            <button
              type="button"
              onClick={() => {
                setError(false);
                setLoaded(false);
                setReloadKey((key) => key + 1);
              }}
              className="mt-3 inline-flex h-9 items-center justify-center rounded-lg border border-line px-3 text-xs font-medium text-paper transition-colors hover:border-line-strong"
            >
              {dict.errors.retry}
            </button>
          </div>
        </div>
      ) : null}

      <div className="pointer-events-none absolute left-1/2 top-3 z-20 hidden -translate-x-1/2 sm:block">
        <span className="rounded-full border border-line bg-ink px-3 py-1 text-[10px] text-muted">
          {dict.controls.flatHint}
        </span>
      </div>

      <ViewerControls
        dict={dict}
        onZoomIn={() => zoomBy(0.25)}
        onZoomOut={() => zoomBy(-0.25)}
        onReset={reset}
        fit={fit}
        onFit={toggleFit}
      />
    </div>
  );
}
