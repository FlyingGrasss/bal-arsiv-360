"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";

import {
  NoktalamaViewer,
  type ViewDirection,
} from "@/components/noktalama/NoktalamaViewer";
import { useProgressivePanorama } from "@/components/panorama/useProgressivePanorama";
import type { ArchivePhoto } from "@/content/archive-photos";
import {
  archiveCatalog,
  defaultAssignments,
  getPhotoCounts,
  type ArchiveAssignment,
  type ArchiveAssignments,
} from "@/lib/archive-catalog";
import { defaultPhotoAngles, type PhotoAngles } from "@/lib/photo-angles";
import { locations } from "@/lib/tour-data";

const STORAGE_KEY = "bal-archive-assignments:v1";
const ANGLES_STORAGE_KEY = "bal-photo-angles:v1";
const CAN_WRITE_DEV_FILE = process.env.NODE_ENV === "development";
const SAVE_DELAY_MS = 500;
const TOTAL = archiveCatalog.length;
const KBD_CLASS =
  "inline-flex min-w-5 items-center justify-center rounded border border-line bg-ink px-1.5 py-0.5 font-mono text-[10px] leading-none text-paper";

type SaveState = "loading" | "saving" | "saved" | "local";

const SAVE_LABELS: Record<SaveState, string> = {
  loading: "Yükleniyor…",
  saving: "Kaydediliyor…",
  saved: "Kaydedildi",
  local: "Yerel kayıt",
};

function isAssignment(value: unknown): value is ArchiveAssignment {
  return (
    value === "skipped" ||
    (typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 0 &&
      value < locations.length)
  );
}

function parseAssignments(value: unknown): ArchiveAssignments | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  const entries: [string, ArchiveAssignment][] = [];
  for (const [key, assignment] of Object.entries(value)) {
    if (!isAssignment(assignment)) {
      return null;
    }
    entries.push([key, assignment]);
  }

  return Object.fromEntries(entries);
}

function parseAngles(value: unknown): PhotoAngles | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  const entries: [string, PhotoAngles[string]][] = [];
  for (const [key, angle] of Object.entries(value)) {
    if (typeof angle !== "object" || angle === null) return null;
    const record = angle as Record<string, unknown>;
    if (
      !Number.isInteger(record.location) ||
      (record.location as number) < 0 ||
      (record.location as number) >= locations.length ||
      typeof record.yaw !== "number" ||
      record.yaw < 0 ||
      record.yaw > 360 ||
      typeof record.pitch !== "number" ||
      record.pitch < -90 ||
      record.pitch > 90 ||
      typeof record.span !== "number" ||
      record.span < 10 ||
      record.span > 180 ||
      (record.source !== "manual" && record.source !== "auto")
    ) {
      return null;
    }
    entries.push([key, angle as PhotoAngles[string]]);
  }

  return Object.fromEntries(entries);
}

function firstUnassignedIndex(assignments: ArchiveAssignments): number {
  const index = archiveCatalog.findIndex(
    (entry) => assignments[entry.id] === undefined,
  );
  return index === -1 ? 0 : index;
}

function findNextOpenIndex(
  assignments: ArchiveAssignments,
  from: number,
): number {
  for (let offset = 1; offset < TOTAL; offset += 1) {
    const index = (from + offset) % TOTAL;
    if (assignments[archiveCatalog[index].id] === undefined) {
      return index;
    }
  }
  return -1;
}

function assignmentText(assignment: ArchiveAssignment | undefined): string {
  if (typeof assignment === "number") {
    return `Konum ${assignment} · ${locations[assignment]?.name.tr ?? "Bilinmeyen konum"}`;
  }
  if (assignment === "skipped") {
    return "Atlandı";
  }
  return "Atanmadı";
}

function assignmentAccessibleText(
  assignment: ArchiveAssignment | undefined,
): string {
  if (typeof assignment === "number") {
    return `konum ${assignment} · ${locations[assignment]?.name.tr ?? "bilinmeyen konum"}`;
  }
  if (assignment === "skipped") {
    return "atlandı";
  }
  return "atanmadı";
}

export function TaggingWorkbench() {
  const [assignments, setAssignments] = useState<ArchiveAssignments>(
    () => ({ ...defaultAssignments }),
  );
  const assignmentsRef = useRef<ArchiveAssignments>({
    ...defaultAssignments,
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [locationIndex, setLocationIndex] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("loading");
  const [importError, setImportError] = useState<string | null>(null);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dirtyRef = useRef(false);

  const [angles, setAngles] = useState<PhotoAngles>(() => ({
    ...defaultPhotoAngles,
  }));
  const anglesRef = useRef<PhotoAngles>({ ...defaultPhotoAngles });
  const [anglesHydrated, setAnglesHydrated] = useState(false);
  const [angleSaveState, setAngleSaveState] = useState<SaveState>("loading");
  const angleDirtyRef = useRef(false);
  const [view, setView] = useState({ yaw: 0, pitch: 0 });
  const [span, setSpan] = useState(60);
  const viewRef = useRef<ViewDirection | null>(null);

  const currentEntry = archiveCatalog[currentIndex] ?? archiveCatalog[0];
  const currentId = currentEntry.id;
  const currentAssignment = assignments[currentId];
  const location = locations[locationIndex] ?? locations[0];
  const { texture, textureId, error, retry } = useProgressivePanorama(
    location.panoramaId,
  );
  const ready = textureId === location.panoramaId;

  const progress = useMemo(() => {
    let assigned = 0;
    let skipped = 0;

    for (const entry of archiveCatalog) {
      const assignment = assignments[entry.id];
      if (typeof assignment === "number") {
        assigned += 1;
      } else if (assignment === "skipped") {
        skipped += 1;
      }
    }

    return {
      assigned,
      skipped,
      unassigned: archiveCatalog.length - assigned - skipped,
    };
  }, [assignments]);

  const locationCounts = useMemo(
    () => getPhotoCounts(assignments),
    [assignments],
  );
  const selectedLocationCount = locationCounts.get(locationIndex)?.length ?? 0;

  const viewerPhoto = useMemo<ArchivePhoto>(
    () => ({
      id: currentEntry.id,
      location: locationIndex,
      image: currentEntry.image,
      aspect: currentEntry.aspect,
      title: { tr: currentEntry.title, en: currentEntry.title },
      year: "",
      note: { tr: "", en: "" },
    }),
    [currentEntry, locationIndex],
  );

  const selectEntry = useCallback(
    (index: number, source?: ArchiveAssignments) => {
      const nextIndex = ((index % TOTAL) + TOTAL) % TOTAL;
      setCurrentIndex(nextIndex);

      const assignment = (source ?? assignmentsRef.current)[
        archiveCatalog[nextIndex].id
      ];
      if (
        typeof assignment === "number" &&
        assignment >= 0 &&
        assignment < locations.length
      ) {
        setLocationIndex(assignment);
      }

      const angle = anglesRef.current[archiveCatalog[nextIndex].id];
      if (angle) {
        setSpan(angle.span);
      }
    },
    [],
  );

  const commitAssignments = useCallback((next: ArchiveAssignments) => {
    dirtyRef.current = true;
    assignmentsRef.current = next;
    setAssignments(next);
    setSaveState(CAN_WRITE_DEV_FILE ? "saving" : "local");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4000);
    let cancelled = false;

    const load = async () => {
      let loaded: ArchiveAssignments | null = null;
      let fromServer = false;

      if (CAN_WRITE_DEV_FILE) {
        try {
          const response = await fetch("/api/archive-assignments", {
            cache: "no-store",
            signal: controller.signal,
          });
          if (response.ok) {
            const parsed = parseAssignments(
              await response.json().catch(() => null),
            );
            if (parsed) {
              loaded = parsed;
              fromServer = true;
            }
          }
        } catch {
          // API erişilemezse yerel kayda düşülür.
        }
      }

      window.clearTimeout(timeout);

      if (!loaded) {
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = parseAssignments(JSON.parse(raw));
            if (parsed) {
              loaded = parsed;
            }
          }
        } catch {
          // Bozuk yerel kayıt yok sayılır.
        }
      }

      if (cancelled) {
        return;
      }

      const resolved = loaded ?? { ...defaultAssignments };
      assignmentsRef.current = resolved;
      setAssignments(resolved);
      setHydrated(true);
      setSaveState(fromServer ? "saved" : "local");
      selectEntry(firstUnassignedIndex(resolved), resolved);
    };

    void load();

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [selectEntry]);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4000);
    let cancelled = false;

    const load = async () => {
      let loaded: PhotoAngles | null = null;
      let fromServer = false;

      if (CAN_WRITE_DEV_FILE) {
        try {
          const response = await fetch("/api/photo-angles", {
            cache: "no-store",
            signal: controller.signal,
          });
          if (response.ok) {
            const parsed = parseAngles(await response.json().catch(() => null));
            if (parsed) {
              loaded = parsed;
              fromServer = true;
            }
          }
        } catch {
          // Fall back to local storage below.
        }
      }

      window.clearTimeout(timeout);

      if (!loaded) {
        try {
          const raw = window.localStorage.getItem(ANGLES_STORAGE_KEY);
          if (raw) {
            const parsed = parseAngles(JSON.parse(raw));
            if (parsed) loaded = parsed;
          }
        } catch {
          // Ignore a corrupt local record.
        }
      }

      if (cancelled) return;

      const resolved = loaded ?? { ...defaultPhotoAngles };
      anglesRef.current = resolved;
      setAngles(resolved);
      setAnglesHydrated(true);
      setAngleSaveState(fromServer ? "saved" : "local");
    };

    void load();

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
    } catch {
      // Depolama kapalıysa yalnızca durum rozetiyle yetinilir.
    }

    if (!dirtyRef.current) {
      // İlk yüklemede dosyayı yeniden yazıp izleyiciyi tetiklememek için
      // yalnızca kullanıcı değişikliklerini gönder.
      return;
    }

    if (!CAN_WRITE_DEV_FILE) {
      // Production'da API devre dışıdır; tarayıcı kaydı + JSON indirme kullanılır.
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch("/api/archive-assignments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(assignments),
            signal: controller.signal,
          });
          if (controller.signal.aborted) {
            return;
          }
          setSaveState(response.ok ? "saved" : "local");
        } catch {
          if (controller.signal.aborted) {
            return;
          }
          setSaveState("local");
        }
      })();
    }, SAVE_DELAY_MS);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [assignments, hydrated]);

  useEffect(() => {
    if (!anglesHydrated) return;

    try {
      window.localStorage.setItem(ANGLES_STORAGE_KEY, JSON.stringify(angles));
    } catch {
      // Local storage may be disabled; the badge still reports the state.
    }

    if (!angleDirtyRef.current) return;
    if (!CAN_WRITE_DEV_FILE) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch("/api/photo-angles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(angles),
            signal: controller.signal,
          });
          if (controller.signal.aborted) return;
          setAngleSaveState(response.ok ? "saved" : "local");
        } catch {
          if (controller.signal.aborted) return;
          setAngleSaveState("local");
        }
      })();
    }, SAVE_DELAY_MS);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [angles, anglesHydrated]);

  useEffect(() => {
    activeThumbRef.current?.scrollIntoView({
      block: "nearest",
      inline: "center",
    });
  }, [currentIndex]);

  const assignCurrent = useCallback(() => {
    if (!hydrated) {
      return;
    }

    const next: ArchiveAssignments = {
      ...assignmentsRef.current,
      [currentId]: locationIndex,
    };
    commitAssignments(next);

    const nextIndex = findNextOpenIndex(next, currentIndex);
    if (nextIndex !== -1) {
      selectEntry(nextIndex, next);
    }
  }, [
    hydrated,
    currentId,
    locationIndex,
    currentIndex,
    commitAssignments,
    selectEntry,
  ]);

  const skipCurrent = useCallback(() => {
    if (!hydrated) {
      return;
    }

    const next: ArchiveAssignments = {
      ...assignmentsRef.current,
      [currentId]: "skipped",
    };
    commitAssignments(next);

    const nextIndex = findNextOpenIndex(next, currentIndex);
    if (nextIndex !== -1) {
      selectEntry(nextIndex, next);
    }
  }, [hydrated, currentId, currentIndex, commitAssignments, selectEntry]);

  const commitAngles = useCallback((next: PhotoAngles) => {
    angleDirtyRef.current = true;
    anglesRef.current = next;
    setAngles(next);
    setAngleSaveState(CAN_WRITE_DEV_FILE ? "saving" : "local");
  }, []);

  const saveCurrentAngle = useCallback(() => {
    const latest = viewRef.current;
    if (!latest) return;

    commitAngles({
      ...anglesRef.current,
      [currentId]: {
        location: locationIndex,
        yaw: Number(latest.yaw.toFixed(1)),
        pitch: Number(latest.pitch.toFixed(1)),
        span,
        source: "manual",
      },
    });
  }, [commitAngles, currentId, locationIndex, span]);

  const adjustSpan = useCallback((delta: number) => {
    setSpan((current) => Math.max(20, Math.min(120, current + delta)));
  }, []);

  const moveCurrent = useCallback(
    (delta: number) => {
      selectEntry(currentIndex + delta);
    },
    [currentIndex, selectEntry],
  );

  const exportAssignments = useCallback(() => {
    const blob = new Blob(
      [`${JSON.stringify(assignmentsRef.current, null, 2)}\n`],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "photo-locations.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const exportAngles = useCallback(() => {
    const blob = new Blob(
      [`${JSON.stringify(anglesRef.current, null, 2)}\n`],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "photo-angles.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const handleImport = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) {
        return;
      }

      setImportError(null);
      try {
        const text = (await file.text()).replace(/^\uFEFF/, "");
        const parsed = parseAssignments(JSON.parse(text));
        if (!parsed) {
          setImportError(
            `Geçersiz dosya: her değer 0–${locations.length - 1} arası tam sayı veya "skipped" olmalı.`,
          );
          return;
        }

        commitAssignments(parsed);
        selectEntry(firstUnassignedIndex(parsed), parsed);
      } catch {
        setImportError(
          "Dosya okunamadı. Geçerli bir photo-locations.json seç.",
        );
      }
    },
    [commitAssignments, selectEntry],
  );

  const handleLocationChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const next = Number(event.target.value);
      if (
        Number.isInteger(next) &&
        next >= 0 &&
        next < locations.length
      ) {
        setLocationIndex(next);
      }
    },
    [],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }

      const target = event.target;
      if (target instanceof HTMLElement) {
        const tagName = target.tagName;
        if (
          tagName === "INPUT" ||
          tagName === "SELECT" ||
          tagName === "TEXTAREA" ||
          target.isContentEditable
        ) {
          return;
        }
      }

      if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) {
          assignCurrent();
        }
        return;
      }

      if (event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (!event.repeat) {
          skipCurrent();
        }
        return;
      }

      if (event.key.toLowerCase() === "a") {
        event.preventDefault();
        if (!event.repeat) saveCurrentAngle();
        return;
      }

      if (event.key === "[" || event.key === "]") {
        event.preventDefault();
        if (!event.repeat) adjustSpan(event.key === "[" ? -5 : 5);
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        moveCurrent(1);
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        moveCurrent(-1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [adjustSpan, assignCurrent, moveCurrent, saveCurrentAngle, skipCurrent]);

  const saveTone =
    saveState === "local"
      ? "border-amber-700/60 bg-amber-950/30 text-amber-200"
      : "border-line bg-ink text-paper-dim";

  return (
    <div className="min-h-dvh bg-ink text-paper">
      <header className="border-b border-line bg-ink">
        <div className="mx-auto flex w-full max-w-[112rem] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <Link
              href="/"
              className="text-[10px] font-medium uppercase tracking-[0.16em] text-accent-strong"
            >
              ← Tura dön
            </Link>
            <h1 className="mt-0.5 font-serif text-xl leading-tight sm:text-2xl">
              Arşiv Fotoğrafı Etiketleme
            </h1>
          </div>

          <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
            <div className="flex items-baseline gap-1.5">
              <dt className="text-muted">Atanan</dt>
              <dd className="font-semibold tabular-nums text-paper">
                {progress.assigned}
                <span className="font-normal text-muted">/{TOTAL}</span>
              </dd>
            </div>
            <div className="flex items-baseline gap-1.5">
              <dt className="text-muted">Atlanan</dt>
              <dd className="font-semibold tabular-nums text-paper-dim">
                {progress.skipped}
              </dd>
            </div>
            <div className="flex items-baseline gap-1.5">
              <dt className="text-muted">Bekleyen</dt>
              <dd className="font-semibold tabular-nums text-paper-dim">
                {progress.unassigned}
              </dd>
            </div>
          </dl>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span
              role="status"
              aria-live="polite"
              title={
                saveState === "local"
                  ? "Sunucuya yazılamadı; değişiklikler bu tarayıcıda tutuluyor."
                  : undefined
              }
              className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] ${saveTone}`}
            >
              <span
                aria-hidden
                className={`h-1.5 w-1.5 rounded-full ${
                  saveState === "local"
                    ? "bg-amber-300"
                    : saveState === "loading"
                      ? "bg-muted"
                      : "bg-accent"
                }`}
              />
              {SAVE_LABELS[saveState]}
            </span>

            <button
              type="button"
              onClick={exportAssignments}
              className="inline-flex h-8 items-center rounded-full border border-line bg-ink px-3 text-[11px] text-paper-dim transition-colors hover:border-line-strong hover:text-paper"
            >
              JSON indir
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={!hydrated}
              className="inline-flex h-8 items-center rounded-full border border-line bg-ink px-3 text-[11px] text-paper-dim transition-colors hover:border-line-strong hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
            >
              JSON yükle
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              aria-label="photo-locations.json dosyası seç"
              tabIndex={-1}
              className="sr-only"
            />
          </div>
        </div>

        {importError ? (
          <p
            role="alert"
            className="mx-auto w-full max-w-[112rem] px-4 pb-2 text-[11px] text-red-300 sm:px-6"
          >
            {importError}
          </p>
        ) : null}
      </header>

      <section
        aria-label="Fotoğraf şeridi"
        aria-busy={!hydrated}
        className="border-b border-line bg-ink-soft/40"
      >
        <div className="mx-auto w-full max-w-[112rem] px-4 py-2 sm:px-6">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted">
              Fotoğraf şeridi · {TOTAL}
            </p>
            <p className="text-[10px] text-muted">
              Sayı = atandığı konum · − = atlandı
            </p>
          </div>
          <div className="scene-strip flex gap-1.5 overflow-x-auto pb-1">
            {archiveCatalog.map((entry, index) => {
              const assignment = assignments[entry.id];
              const isActive = index === currentIndex;

              return (
                <button
                  key={entry.id}
                  ref={
                    isActive
                      ? (node) => {
                          activeThumbRef.current = node;
                        }
                      : undefined
                  }
                  type="button"
                  onClick={() => selectEntry(index)}
                  aria-current={isActive ? "true" : undefined}
                  aria-label={`${index + 1}. ${entry.title} · ${assignmentAccessibleText(assignment)}`}
                  title={`${index + 1}. ${entry.title} · ${assignmentAccessibleText(assignment)}`}
                  className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-md border bg-ink transition-colors ${
                    isActive
                      ? "border-accent ring-2 ring-accent/40"
                      : "border-line hover:border-line-strong"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- sabit arşiv türevi */}
                  <img
                    src={entry.thumb}
                    alt=""
                    loading="lazy"
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                  {typeof assignment === "number" ? (
                    <span
                      aria-hidden
                      className="absolute bottom-0 right-0 rounded-tl bg-accent px-1 text-[9px] font-semibold leading-4 text-ink"
                    >
                      {assignment}
                    </span>
                  ) : assignment === "skipped" ? (
                    <span
                      aria-hidden
                      className="absolute bottom-0 right-0 rounded-tl bg-line-strong px-1 text-[9px] font-semibold leading-4 text-paper"
                    >
                      −
                    </span>
                  ) : null}
                  {isActive ? (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-accent-strong/60"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <main
        aria-busy={!hydrated}
        className="mx-auto grid w-full max-w-[112rem] gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)]"
      >
        <aside className="flex min-w-0 flex-col gap-3">
          <section className="rounded-xl border border-line bg-ink-soft p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.14em] text-muted">
                  Seçili fotoğraf · {currentIndex + 1}/{TOTAL}
                </p>
                <h2 className="mt-0.5 font-serif text-lg leading-snug">
                  {currentEntry.title}
                </h2>
                <p className="mt-0.5 break-all font-mono text-[10px] text-muted">
                  {currentEntry.sourceFile}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[10px] tabular-nums text-paper-dim">
                {currentEntry.width}×{currentEntry.height}
              </span>
            </div>

            <div className="relative mt-2 overflow-hidden rounded-md border border-line bg-black/50">
              {/* eslint-disable-next-line @next/next/no-img-element -- sabit arşiv türevi */}
              <img
                src={currentEntry.image}
                alt={`${currentEntry.title} arşiv fotoğrafı`}
                className="mx-auto max-h-[32dvh] w-full object-contain"
              />
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-line bg-ink px-2.5 py-1.5 text-[11px]">
              <span className="text-muted">Durum</span>
              <span
                className={
                  typeof currentAssignment === "number"
                    ? "text-accent-strong"
                    : currentAssignment === "skipped"
                      ? "text-paper-dim"
                      : "text-muted"
                }
              >
                {assignmentText(currentAssignment)}
              </span>
            </div>
            <p className="mt-1 text-[10px] text-muted">
              Seçili konum: {locationIndex} · {location.name.tr}
            </p>
          </section>

          <section className="rounded-xl border border-line bg-ink-soft p-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => moveCurrent(-1)}
                className="inline-flex h-9 items-center justify-between gap-2 rounded-md border border-line bg-ink px-2.5 text-xs text-paper-dim transition-colors hover:border-line-strong hover:text-paper"
              >
                <span>Önceki</span>
                <kbd className={KBD_CLASS}>←</kbd>
              </button>
              <button
                type="button"
                onClick={() => moveCurrent(1)}
                className="inline-flex h-9 items-center justify-between gap-2 rounded-md border border-line bg-ink px-2.5 text-xs text-paper-dim transition-colors hover:border-line-strong hover:text-paper"
              >
                <span>Sonraki</span>
                <kbd className={KBD_CLASS}>→</kbd>
              </button>
            </div>

            <button
              type="button"
              onClick={assignCurrent}
              disabled={!hydrated}
              title={`Seçili fotoğrafı ${locationIndex} · ${location.name.tr} konumuna ata`}
              className="mt-2 flex w-full items-center justify-between gap-2 rounded-md bg-accent px-3 py-2 text-left text-sm font-medium text-ink transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Bu konuma ata</span>
              <kbd className="rounded border border-ink/30 bg-ink/15 px-1.5 py-0.5 font-mono text-[10px] leading-none text-ink">
                Space
              </kbd>
            </button>

            <button
              type="button"
              onClick={skipCurrent}
              disabled={!hydrated}
              className="mt-2 flex w-full items-center justify-between gap-2 rounded-md border border-line bg-ink px-3 py-1.5 text-xs text-paper-dim transition-colors hover:border-line-strong hover:text-paper disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Atla</span>
              <kbd className={KBD_CLASS}>S</kbd>
            </button>
          </section>

          <section className="rounded-xl border border-line bg-ink-soft p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
                Açı işaretleme
              </p>
              <span className="text-[10px] text-muted">
                {SAVE_LABELS[angleSaveState]}
              </span>
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">
              Panoramayı fotoğrafın çekildiği yöne çevir, açıyı kaydet. Açı,
              tur sahnesindeki yatay yöndür.
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
              <div>
                <p className="text-muted">Yaw</p>
                <p className="font-medium tabular-nums text-paper">
                  {Math.round(view.yaw)}°
                </p>
              </div>
              <div>
                <p className="text-muted">Pitch</p>
                <p className="font-medium tabular-nums text-paper">
                  {Math.round(view.pitch)}°
                </p>
              </div>
              <div>
                <p className="text-muted">Açıklık</p>
                <p className="font-medium tabular-nums text-paper">{span}°</p>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-[auto_auto_1fr] gap-1.5">
              <button
                type="button"
                onClick={() => adjustSpan(-5)}
                className="h-8 rounded-md border border-line bg-ink px-2 text-xs text-paper-dim hover:border-line-strong hover:text-paper"
                aria-label="Açıklığı 5 derece azalt"
              >
                −5°
              </button>
              <button
                type="button"
                onClick={() => adjustSpan(5)}
                className="h-8 rounded-md border border-line bg-ink px-2 text-xs text-paper-dim hover:border-line-strong hover:text-paper"
                aria-label="Açıklığı 5 derece artır"
              >
                +5°
              </button>
              <button
                type="button"
                onClick={saveCurrentAngle}
                disabled={!anglesHydrated}
                className="flex h-8 items-center justify-between gap-2 rounded-md bg-accent px-2.5 text-xs font-medium text-ink transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Açıyı kaydet</span>
                <kbd className="rounded border border-ink/30 bg-ink/15 px-1.5 py-0.5 font-mono text-[10px] leading-none">
                  A
                </kbd>
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              {angles[currentId] ? (
                <p className="text-[10px] text-accent-strong">
                  Kayıtlı: {angles[currentId].yaw}° · {angles[currentId].span}°
                </p>
              ) : (
                <p className="text-[10px] text-muted">
                  Bu fotoğraf için henüz açı kaydedilmedi.
                </p>
              )}
              <button
                type="button"
                onClick={exportAngles}
                className="shrink-0 text-[10px] text-paper-dim underline decoration-line-strong underline-offset-4 hover:text-paper"
              >
                Açıları indir
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-line bg-ink-soft p-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
              Kısayollar
            </p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1.5 text-[11px] text-paper-dim">
              <dt>
                <kbd className={KBD_CLASS}>Space</kbd>
              </dt>
              <dd>Ata ve sonraki açık fotoğrafa geç</dd>
              <dt>
                <kbd className={KBD_CLASS}>S</kbd>
              </dt>
              <dd>Atla ve sonraki açık fotoğrafa geç</dd>
              <dt className="whitespace-nowrap">
                <kbd className={KBD_CLASS}>←</kbd>{" "}
                <kbd className={KBD_CLASS}>→</kbd>
              </dt>
              <dd>Katalogda gezin</dd>
              <dt>
                <kbd className={KBD_CLASS}>A</kbd>
              </dt>
              <dd>Seçili yönü açı olarak kaydet</dd>
              <dt className="whitespace-nowrap">
                <kbd className={KBD_CLASS}>[</kbd>{" "}
                <kbd className={KBD_CLASS}>]</kbd>
              </dt>
              <dd>Açıklığı 5° değiştir</dd>
            </dl>
            <p className="mt-2 text-[10px] leading-relaxed text-muted">
              Form alanlarına yazarken kısayollar devre dışı kalır.
            </p>
          </section>
        </aside>

        <section className="flex min-w-0 flex-col gap-3">
          <div className="rounded-xl border border-line bg-ink-soft p-3">
            <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
              <div className="grid min-w-[220px] flex-1 gap-1 text-xs text-paper-dim">
                <label htmlFor="tour-location">
                  Tur konumu ({locations.length})
                </label>
                <select
                  id="tour-location"
                  value={locationIndex}
                  onChange={handleLocationChange}
                  className="h-9 w-full rounded-md border border-line bg-ink px-2 text-sm text-paper"
                >
                  {locations.map((entry, index) => (
                    <option
                      key={`${entry.panoramaId}-${index}`}
                      value={index}
                    >
                      {index} · {entry.name.tr}
                    </option>
                  ))}
                </select>
              </div>
              <p className="pb-1.5 text-xs text-paper-dim">
                Bu konumda{" "}
                <span className="font-medium tabular-nums text-paper">
                  {selectedLocationCount}
                </span>{" "}
                fotoğraf
              </p>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Panorama {location.panoramaId} ·{" "}
              <span className="text-paper-dim">{location.name.tr}</span>.
              Seçili fotoğrafı bu konuma{" "}
              <kbd className={KBD_CLASS}>Space</kbd> ile ata.
            </p>
          </div>

          <div className="relative min-h-[420px] h-[62dvh] overflow-hidden rounded-xl border border-line bg-black/40">
            <NoktalamaViewer
              texture={texture}
              rotation={location.panoramaRotation ?? [0, 0, 0]}
              initialTarget={location.initialCameraTarget ?? [0, 0, 0]}
              resetKey={location.panoramaId}
              canPick={false}
              photo={viewerPhoto}
              points={[]}
              onPick={() => {}}
              viewRef={viewRef}
              onView={(yaw, pitch) => setView({ yaw, pitch })}
            />

            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-black/60 to-transparent p-3">
              <p className="max-w-md rounded-md bg-black/45 px-2.5 py-1.5 text-[11px] leading-relaxed text-paper">
                <span className="text-accent-strong">{location.name.tr}</span>{" "}
                · panoramayı sürükle, incele.
              </p>
              <span className="rounded-full bg-black/45 px-2.5 py-1 text-[10px] tabular-nums text-paper-dim">
                {locationIndex} · panorama {location.panoramaId}
              </span>
            </div>

            {!ready && !error ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink/90">
                <span
                  aria-hidden
                  className="h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent"
                />
                <p className="text-xs text-paper-dim">
                  Panorama yükleniyor…
                </p>
              </div>
            ) : null}

            {error ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink/90">
                <p className="text-sm text-paper-dim">
                  Panorama yüklenemedi.
                </p>
                <button
                  type="button"
                  onClick={retry}
                  className="rounded-full border border-line bg-ink-soft px-4 py-1.5 text-xs text-paper"
                >
                  Tekrar dene
                </button>
              </div>
            ) : null}
          </div>
        </section>
      </main>
    </div>
  );
}
