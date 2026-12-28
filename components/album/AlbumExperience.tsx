"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import HTMLFlipBook from "react-pageflip";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Maximize2,
  PenLine,
  X,
} from "lucide-react";

import { AlbumHeader } from "@/components/album/AlbumHeader";
import { AlbumPageNav } from "@/components/album/AlbumPageNav";
import { archiveCatalog, defaultAssignments } from "@/lib/archive-catalog";
import { albumCatalog } from "@/lib/album-catalog";
import { locations } from "@/lib/tour-data";
import type { AlbumMemory } from "@/lib/album";

type BookPage = {
  key: string;
  photoId: string | null;
  imageUrl: string | null;
  fullImageUrl: string | null;
  title: string;
  /** Where and when an uploaded photo was taken, as the sender wrote it. */
  origin: string | null;
  details: string | null;
  memories: AlbumMemory[];
};

function displayTitle(title: string, fallback?: string) {
  const clean = title.replace(/_/g, " ").trim();
  if (!clean || /^MG\s*\d+/i.test(clean) || /^tara\d+/i.test(clean) || /^scan\d+/i.test(clean)) {
    return fallback || "BAL Arşivi";
  }
  return clean;
}

function PhotoPage({
  page,
  index,
  total,
  onExpand,
}: {
  page: BookPage;
  index: number;
  total: number;
  onExpand: (page: BookPage) => void;
}) {
  const downRef = useRef<{ x: number; y: number } | null>(null);
  return (
    <div className="album-page flex h-full flex-col p-4 sm:p-6">
      <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.18em] text-[#9a6a35]">
        <span>BAL Arşiv 360</span>
        <span>
          {index} / {total}
        </span>
      </div>

      <button
        type="button"
        onPointerDown={(event) => {
          downRef.current = { x: event.clientX, y: event.clientY };
        }}
        onClick={(event) => {
          event.stopPropagation();
          const start = downRef.current;
          downRef.current = null;
          if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) {
            return;
          }
          onExpand(page);
        }}
        aria-label={`${page.title} fotoğrafını büyüt`}
        className="album-photo-mat group relative mt-2 flex min-h-0 flex-1 cursor-zoom-in items-center justify-center p-2 sm:p-3"
      >
        {page.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={page.imageUrl}
            alt={page.title}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <div className="text-sm text-[#9a8a72]">Görsel yok</div>
        )}
        <span className="absolute bottom-2 right-2 rounded-full bg-black/60 p-1.5 text-white opacity-0 transition-opacity group-hover:opacity-100">
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </button>

      <div className="mt-3 shrink-0">
        <p className="text-[9px] uppercase tracking-[0.18em] text-[#9a6a35]">
          {page.photoId ? "Arşiv fotoğrafı" : "Yeni anı"}
        </p>
        {page.origin && (
          <p className="mt-1 truncate text-[11px] text-[#5c4b38]" title={page.origin}>
            {page.origin}
          </p>
        )}
        <h2 className="mt-1 line-clamp-2 font-serif text-lg leading-tight text-[#2a1d12] sm:text-xl">
          {page.title}
        </h2>

        {page.memories.length > 0 ? (
          <div className="album-notes mt-2 max-h-24 space-y-2 overflow-y-auto pr-1">
            {page.memories.map((memory) => (
              <div key={memory.id} className="border-l border-[#c9b99f] pl-2">
                <p className="text-[10px] font-medium text-[#2a1d12]">
                  {memory.name}
                  {memory.graduationYear ? ` · ${memory.graduationYear}` : ""}
                </p>
                <p className="line-clamp-3 text-[11px] leading-snug text-[#5c4b38]">
                  {memory.message}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[11px] leading-snug text-[#8d7c65]">
            Bu fotoğrafa henüz anı eklenmemiş.
          </p>
        )}

        <div className="mt-2 flex items-center justify-between gap-2">
          {page.photoId ? (
            <Link
              href={`/album/yeni?photo=${encodeURIComponent(page.photoId)}`}
              className="inline-flex items-center gap-1 text-[10px] font-medium text-[#2a1d12] underline-offset-2 hover:underline"
            >
              <PenLine className="h-3 w-3" aria-hidden="true" />
              Anı ekle
            </Link>
          ) : (
            <Link href="/album/yeni" className="text-[10px] text-[#2a1d12] underline">
              Kendi fotoğrafınla anı ekle
            </Link>
          )}
          <span className="text-[9px] text-[#9a8a72]">
            {page.memories.length ? `${page.memories.length} anı` : ""}
          </span>
        </div>
      </div>
    </div>
  );
}

function CoverPage({ coverImage }: { coverImage?: string }) {
  return (
    <div className="album-page album-cover flex h-full flex-col items-center justify-center p-6 text-center sm:p-8">
      <div className="flex h-full w-full flex-col items-center justify-center border border-[#b9915b]/70 p-5 sm:p-7">
        <p className="text-[9px] uppercase tracking-[0.26em] text-[#d9b784]">BAL Arşiv 360</p>
        <h1 className="mt-4 font-serif text-4xl leading-tight text-[#f8ecd7] sm:text-5xl">
          Anı Albümü
        </h1>
        {coverImage && (
          <div className="mt-5 w-full max-w-[19rem] overflow-hidden rounded-sm border border-[#b9915b]/50 bg-[#f8ecd7] p-1.5 shadow-[0_14px_35px_rgba(0,0,0,0.45)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverImage}
              alt="Bornova Anadolu Lisesi arşivinden kampüs fotoğrafı"
              className="aspect-[4/3] w-full object-cover sepia-[0.25] contrast-[1.05]"
            />
          </div>
        )}
        <div className="my-5 h-px w-16 bg-[#b9915b]/70" />
        <p className="max-w-[15rem] text-xs leading-relaxed text-[#d8c5a9]">
          Eski fotoğraflar, mezun hikâyeleri ve bir okulun hafızası.
        </p>
      </div>
    </div>
  );
}

function EndPage({ memoryCount }: { memoryCount: number }) {
  return (
    <div className="album-page flex h-full flex-col items-center justify-center p-8 text-center">
      <BookOpen className="h-8 w-8 text-[#9a6a35]" aria-hidden="true" />
      <p className="mt-4 text-[10px] uppercase tracking-[0.2em] text-[#9a6a35]">Son sayfa</p>
      <h2 className="mt-3 font-serif text-2xl text-[#2a1d12]">Sen de bir anı bırak.</h2>
      <p className="mt-3 max-w-[16rem] text-sm leading-relaxed text-[#6d5a43]">
        {memoryCount > 0
          ? `${memoryCount} anı bu albümde. Bir fotoğraf seç veya kendi kareni yükle.`
          : "Bir fotoğraf seç veya kendi karenle albüme katıl."}
      </p>
      <Link
        href="/album/yeni"
        className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-[#2a1d12] px-5 text-xs font-medium text-[#f8f2e7] transition-colors hover:bg-[#44301e]"
      >
        <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
        Anı bırak
      </Link>
    </div>
  );
}

export function AlbumExperience() {
  const [memories, setMemories] = useState<AlbumMemory[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);
  const [expanded, setExpanded] = useState<BookPage | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const bookRef = useRef<{
    pageFlip?: () => {
      flipNext: () => void;
      flipPrev: () => void;
      turnToPage: (page: number) => void;
      getRender: () => { finishAnimation: () => void };
    };
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch("/api/album", { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error ?? "Albüm yüklenemedi.");
        }
        setMemories(data.memories ?? []);
        setConfigured(data.configured !== false);
      } catch (loadError) {
        if ((loadError as Error).name === "AbortError") return;
        setError(loadError instanceof Error ? loadError.message : "Albüm yüklenemedi.");
      } finally {
        setLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const coverImage = useMemo(
    () => archiveCatalog.find((entry) => entry.id === "f001")?.preview,
    [],
  );

  const photos = albumCatalog;

  const memoriesByPhoto = useMemo(() => {
    const map = new Map<string, AlbumMemory[]>();
    for (const memory of memories) {
      if (!memory.photoId) continue;
      const list = map.get(memory.photoId) ?? [];
      list.push(memory);
      map.set(memory.photoId, list);
    }
    return map;
  }, [memories]);

  const pages = useMemo<BookPage[]>(() => {
    const catalogPages: BookPage[] = photos.map((photo) => {
      const assigned = defaultAssignments[photo.id];
      const locationName =
        typeof assigned === "number" ? locations[assigned]?.name?.tr : undefined;
      return {
        key: photo.id,
        photoId: photo.id,
        imageUrl: photo.preview,
        fullImageUrl: photo.image,
        title: displayTitle(photo.title, locationName),
        origin: null,
        details: null,
        memories: memoriesByPhoto.get(photo.id) ?? [],
      };
    });
    const uploaded: BookPage[] = memories
      .filter((memory) => !memory.photoId && memory.imageUrl)
      .map((memory) => ({
        key: memory.id,
        photoId: null,
        imageUrl: memory.imageUrl,
        fullImageUrl: memory.imageUrl,
        title: memory.name,
        origin: [memory.photoPlace, memory.photoDate].filter(Boolean).join(" · ") || null,
        details: memory.photoDetails,
        memories: [memory],
      }));
    return [...catalogPages, ...uploaded];
  }, [memories, memoriesByPhoto, photos]);

  const flip = (direction: "next" | "previous") => {
    const api = bookRef.current?.pageFlip?.();
    if (!api) return;
    if (direction === "next") api.flipNext();
    else api.flipPrev();
  };

  const jumpTo = (index: number) => {
    const api = bookRef.current?.pageFlip?.();
    if (!api) return;
    // Settle a running flip first, or it would move one more page after the jump.
    api.getRender().finishAnimation();
    api.turnToPage(index);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      if (event.target instanceof HTMLInputElement) {
        if (event.target.type !== "range") return;
        event.preventDefault();
      }
      const api = bookRef.current?.pageFlip?.();
      if (!api) return;
      if (event.key === "ArrowRight") api.flipNext();
      else api.flipPrev();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Memoized so turning a page does not rebuild all of them.
  const book = useMemo(
    () => (
      <HTMLFlipBook
        ref={bookRef}
        width={580}
        height={820}
        startPage={0}
        size="stretch"
        minWidth={260}
        maxWidth={720}
        minHeight={380}
        maxHeight={920}
        drawShadow
        flippingTime={900}
        usePortrait
        startZIndex={0}
        autoSize
        maxShadowOpacity={0.45}
        showCover={false}
        mobileScrollSupport
        clickEventForward={false}
        useMouseEvents={false}
        // Must stay off: when on, the library rejects its own flipPrev in single-page (phone) mode.
        disableFlipByClick={false}
        swipeDistance={24}
        showPageCorners={false}
        onFlip={(event: { data: number }) => setCurrentPage(event.data)}
        className="album-flipbook"
        style={{}}
      >
        {pages.map((page, index) => (
          <div key={page.key} className="h-full w-full">
            <PhotoPage page={page} index={index + 1} total={pages.length} onExpand={setExpanded} />
          </div>
        ))}
        <div key="end" className="h-full w-full">
          <EndPage memoryCount={memories.length} />
        </div>
        {(pages.length + 1) % 2 !== 0 && (
          <div key="blank" className="album-page h-full w-full" aria-hidden="true" />
        )}
      </HTMLFlipBook>
    ),
    [pages, memories.length],
  );

  return (
    <main className="h-[100dvh] overflow-hidden bg-[#120e0a] px-2 py-2 text-paper sm:px-4">
      <div className="mx-auto flex h-full w-full max-w-none flex-col">
        <AlbumHeader />

        {!configured && (
          <div className="mx-auto mt-6 max-w-2xl rounded-2xl border border-accent/30 bg-ink-soft p-4 text-sm text-paper-dim">
            Albüm deposu henüz yapılandırılmadı; fotoğraflar görünür, anılar kapalı.
          </div>
        )}
        {error && (
          <div className="mx-auto mt-6 max-w-2xl rounded-2xl border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {!opened ? (
          <section className="flex min-h-0 flex-1 items-center justify-center py-2">
            <div className="relative h-[min(84dvh,860px)] w-[min(86vw,600px)] overflow-hidden rounded-[1.4rem] border border-[#3b2b1b] shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
              <CoverPage coverImage={coverImage} />
              <button
                type="button"
                onClick={() => setOpened(true)}
                className="absolute inset-0 z-20 flex items-end justify-center pb-14"
                aria-label="Albümü aç"
              >
                <span className="rounded-full bg-[#d09a5e] px-5 py-2.5 text-xs font-medium text-[#1a120b] shadow-lg">
                  Albümü aç · {pages.length} sayfa
                </span>
              </button>
            </div>
          </section>
        ) : (
        <section className="relative mt-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.2rem] border border-[#3b2b1b] bg-[radial-gradient(circle_at_50%_0%,#3a2919_0%,#1a120b_55%,#0e0a07_100%)] px-0 py-2 shadow-[0_30px_100px_rgba(0,0,0,0.55)] sm:px-2">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent" />
          <div className="album-book-frame relative mx-auto flex min-h-0 w-full flex-1 items-center justify-center">
            {loading ? (
              <div className="flex h-[520px] w-full max-w-3xl items-center justify-center text-sm text-paper-dim">
                Sayfalar hazırlanıyor…
              </div>
            ) : (
              book
            )}
          </div>

          <button
            type="button"
            onClick={() => flip("previous")}
            aria-label="Önceki sayfa"
            className="absolute left-2 top-1/2 z-40 -translate-y-1/2 rounded-full border border-white/20 bg-black/55 p-3 text-white transition-colors hover:bg-black/80"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => flip("next")}
            aria-label="Sonraki sayfa"
            className="absolute right-2 top-1/2 z-40 -translate-y-1/2 rounded-full border border-white/20 bg-black/55 p-3 text-white transition-colors hover:bg-black/80"
          >
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <AlbumPageNav
            current={currentPage}
            total={pages.length}
            newestIndex={pages.length > photos.length ? photos.length : null}
            onJump={jumpTo}
            onClose={() => {
              setOpened(false);
              setCurrentPage(0);
            }}
          />
        </section>
        )}

        {expanded && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${expanded.title} fotoğrafı`}
            onClick={() => setExpanded(null)}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 backdrop-blur-sm"
          >
            <button
              type="button"
              onClick={() => setExpanded(null)}
              aria-label="Fotoğrafı kapat"
              className="absolute right-4 top-4 z-10 rounded-full border border-white/25 bg-black/60 p-2 text-white transition-colors hover:bg-white/15"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <figure
              onClick={(event) => event.stopPropagation()}
              className="flex max-h-[94vh] max-w-[96vw] flex-col items-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={expanded.fullImageUrl ?? expanded.imageUrl ?? undefined}
                alt={expanded.title}
                className="max-h-[80vh] max-w-[94vw] rounded-sm object-contain shadow-[0_20px_80px_rgba(0,0,0,0.7)]"
              />
              <figcaption className="mt-3 rounded-full bg-black/60 px-4 py-1.5 text-xs text-paper-dim">
                {[expanded.title, expanded.origin].filter(Boolean).join(" · ")}
              </figcaption>
              {expanded.details && (
                <p className="mt-2 max-h-[8vh] max-w-xl overflow-y-auto whitespace-pre-line text-center text-xs leading-relaxed text-paper-dim">
                  {expanded.details}
                </p>
              )}
            </figure>
          </div>
        )}

      </div>
    </main>
  );
}
