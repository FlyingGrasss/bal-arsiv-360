"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import HTMLFlipBook from "react-pageflip";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  PenLine,
} from "lucide-react";

import { AlbumHeader } from "@/components/album/AlbumHeader";
import { archiveCatalog, defaultAssignments } from "@/lib/archive-catalog";
import { locations } from "@/lib/tour-data";
import type { AlbumMemory } from "@/lib/album";

type BookPage = {
  key: string;
  photoId: string | null;
  imageUrl: string | null;
  title: string;
  memories: AlbumMemory[];
};

function displayTitle(title: string, fallback?: string) {
  const clean = title.replace(/_/g, " ").trim();
  if (!clean || /^MG\s*\d+/i.test(clean) || /^tara\d+/i.test(clean) || /^scan\d+/i.test(clean)) {
    return fallback || "BAL Arşivi";
  }
  return clean;
}

function PhotoPage({ page, index, total }: { page: BookPage; index: number; total: number }) {
  return (
    <div className="album-page flex h-full flex-col p-5 sm:p-7">
      <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.18em] text-[#9a6a35]">
        <span>BAL Arşiv 360</span>
        <span>
          {index} / {total}
        </span>
      </div>

      <div className="album-photo-mat mt-3 flex min-h-0 flex-1 items-center justify-center p-3">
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
      </div>

      <div className="mt-3 shrink-0">
        <p className="text-[9px] uppercase tracking-[0.18em] text-[#9a6a35]">
          {page.photoId ? "Arşiv fotoğrafı" : "Yeni anı"}
        </p>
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

function CoverPage() {
  return (
    <div className="album-page album-cover flex h-full flex-col items-center justify-center p-8 text-center">
      <div className="flex h-full w-full flex-col items-center justify-center border border-[#b9915b]/70 p-7">
        <p className="text-[9px] uppercase tracking-[0.26em] text-[#d9b784]">BAL Arşiv 360</p>
        <h1 className="mt-5 font-serif text-4xl leading-tight text-[#f8ecd7]">Anı Albümü</h1>
        <div className="my-5 h-px w-16 bg-[#b9915b]/70" />
        <p className="max-w-[15rem] text-xs leading-relaxed text-[#d8c5a9]">
          Eski fotoğraflar, mezun hikâyeleri ve bir okulun hafızası.
        </p>
        <p className="mt-8 text-[10px] uppercase tracking-[0.2em] text-[#b9915b]">
          Sayfayı çevir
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
  const [currentPage, setCurrentPage] = useState(0);
  const bookRef = useRef<{
    pageFlip?: () => { flipNext: () => void; flipPrev: () => void };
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

  const photos = useMemo(
    () =>
      archiveCatalog.filter(
        (entry) => entry.kind === "photo" && typeof defaultAssignments[entry.id] === "number",
      ),
    [],
  );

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
        title: displayTitle(photo.title, locationName),
        memories: memoriesByPhoto.get(photo.id) ?? [],
      };
    });
    const uploaded: BookPage[] = memories
      .filter((memory) => !memory.photoId && memory.imageUrl)
      .map((memory) => ({
        key: memory.id,
        photoId: null,
        imageUrl: memory.imageUrl,
        title: memory.name,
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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const api = bookRef.current?.pageFlip?.();
      if (!api) return;
      if (event.key === "ArrowRight") api.flipNext();
      else api.flipPrev();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <main className="min-h-screen bg-[#120e0a] px-4 py-5 text-paper sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl">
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
          <section className="flex min-h-[72vh] items-center justify-center py-8">
            <div className="relative h-[560px] w-full max-w-[390px] overflow-hidden rounded-[1.4rem] border border-[#3b2b1b] shadow-[0_30px_90px_rgba(0,0,0,0.6)]">
              <CoverPage />
              <button
                type="button"
                onClick={() => setOpened(true)}
                className="absolute inset-0 z-20 flex items-end justify-center pb-8"
                aria-label="Albümü aç"
              >
                <span className="rounded-full bg-[#d09a5e] px-5 py-2.5 text-xs font-medium text-[#1a120b] shadow-lg">
                  Albümü aç · {pages.length} sayfa
                </span>
              </button>
            </div>
          </section>
        ) : (
        <section className="relative mt-5 overflow-hidden rounded-[2rem] border border-[#3b2b1b] bg-[radial-gradient(circle_at_50%_0%,#3a2919_0%,#1a120b_55%,#0e0a07_100%)] px-2 py-7 shadow-[0_30px_100px_rgba(0,0,0,0.55)] sm:px-8 sm:py-10">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/50 to-transparent" />
          <div className="relative mx-auto flex max-w-4xl items-center justify-center">
            {loading ? (
              <div className="flex h-[520px] w-full max-w-3xl items-center justify-center text-sm text-paper-dim">
                Sayfalar hazırlanıyor…
              </div>
            ) : (
              <HTMLFlipBook
                ref={bookRef}
                width={480}
                height={660}
                startPage={0}
                size="stretch"
                minWidth={320}
                maxWidth={520}
                minHeight={480}
                maxHeight={700}
                drawShadow
                flippingTime={900}
                usePortrait
                startZIndex={0}
                autoSize
                maxShadowOpacity={0.45}
                showCover={false}
                mobileScrollSupport
                clickEventForward={false}
                useMouseEvents
                swipeDistance={24}
                showPageCorners={false}
                disableFlipByClick={false}
                onFlip={(event: { data: number }) => setCurrentPage(event.data)}
                className="album-flipbook"
                style={{}}
              >
                {pages.map((page, index) => (
                  <div key={page.key} className="h-full w-full">
                    <PhotoPage page={page} index={index + 1} total={pages.length} />
                  </div>
                ))}
                <div key="end" className="h-full w-full">
                  <EndPage memoryCount={memories.length} />
                </div>
                {(pages.length + 1) % 2 !== 0 && (
                  <div key="blank" className="album-page h-full w-full" aria-hidden="true" />
                )}
              </HTMLFlipBook>
            )}
          </div>

          <div className="relative mx-auto mt-5 flex max-w-3xl items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => flip("previous")}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/20 px-4 text-sm text-paper-dim transition-colors hover:border-accent hover:text-paper"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Önceki
            </button>
            <p className="hidden text-[10px] uppercase tracking-[0.18em] text-muted sm:block">
              Sayfayı çevir veya ok tuşlarını kullan
            </p>
            <button
              type="button"
              onClick={() => flip("next")}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-ink transition-colors hover:bg-accent-strong"
            >
              Sonraki
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="relative mt-4 text-center text-[11px] text-muted">
            {pages.length} sayfa · {memories.length} anı · sayfa {Math.max(1, currentPage + 1)} /{" "}
            {pages.length + 1 + ((pages.length + 1) % 2 !== 0 ? 1 : 0)}
          </p>
        </section>
        )}

        <footer className="mt-7 border-t border-line pt-4 text-[11px] text-muted">
          BAL Arşiv 360 · Anılar moderasyon sonrası yayınlanır.{" "}
          <Link href="/album/yeni" className="underline-offset-4 hover:text-paper hover:underline">
            Anı bırak
          </Link>
        </footer>
      </div>
    </main>
  );
}
