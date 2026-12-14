"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ImageIcon,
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

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function displayTitle(title: string, fallback?: string) {
  const clean = title.replace(/_/g, " ").trim();
  if (!clean || /^MG\s*\d+/i.test(clean) || /^tara\d+/i.test(clean) || /^scan\d+/i.test(clean)) {
    return fallback || "BAL Arşivi";
  }
  return clean;
}

export function AlbumExperience() {
  const [memories, setMemories] = useState<AlbumMemory[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [opened, setOpened] = useState(false);
  const [spread, setSpread] = useState(0);
  const [flip, setFlip] = useState<"next" | "previous" | null>(null);
  const [flipPage, setFlipPage] = useState<BookPage | null>(null);
  const flipTimer = useRef<number | null>(null);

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
    return () => {
      controller.abort();
      if (flipTimer.current) window.clearTimeout(flipTimer.current);
    };
  }, []);

  const photos = useMemo(() => archiveCatalog.filter((entry) => entry.kind === "photo" && typeof defaultAssignments[entry.id] === "number"), []);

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

  const turn = useCallback(
    (direction: 1 | -1) => {
      if (flip || pages.length === 0) return;
      const target = spread + direction;
      if (target < 0 || target >= pages.length) return;
      setFlipPage(pages[spread] ?? null);
      setSpread(target);
      setFlip(direction === 1 ? "next" : "previous");
      flipTimer.current = window.setTimeout(() => {
        setFlip(null);
        setFlipPage(null);
      }, 560);
    },
    [flip, pages, spread],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!opened) return;
      if (event.key === "ArrowRight") turn(1);
      if (event.key === "ArrowLeft") turn(-1);
      if (event.key === "Escape") setOpened(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [opened, turn]);

  const page = pages[spread];
  const hasPrevious = spread > 0;
  const hasNext = spread < pages.length - 1;

  return (
    <main className="min-h-screen bg-ink px-5 py-6 text-paper sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <AlbumHeader />

        {!opened ? (
          <section className="flex min-h-[70vh] items-center justify-center py-10">
            <div className="relative w-full max-w-lg overflow-hidden rounded-[2rem] border border-accent/30 bg-[#17120d] p-8 text-center shadow-2xl sm:p-12">
              <div className="pointer-events-none absolute inset-3 rounded-[1.5rem] border border-accent/20" />
              <p className="text-[11px] uppercase tracking-[0.24em] text-accent">BAL Arşiv 360</p>
              <h1 className="mt-4 font-serif text-4xl leading-tight text-paper sm:text-5xl">
                Anı Albümü
              </h1>
              <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-paper-dim">
                Eski fotoğraflar, mezun hikâyeleri ve bir okulun hafızası. Sayfaları çevir,
                bir fotoğrafın yanına anını bırak.
              </p>
              <button
                type="button"
                onClick={() => setOpened(true)}
                className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-accent px-6 text-sm font-medium text-ink transition-colors hover:bg-accent-strong"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Albümü aç
              </button>
              <p className="mt-5 text-[11px] text-muted">
                {loading ? "Sayfalar hazırlanıyor…" : `${pages.length} sayfa`}
              </p>
            </div>
          </section>
        ) : (
          <>
            {!configured && (
              <div className="mx-auto mt-6 max-w-3xl rounded-2xl border border-accent/30 bg-ink-soft p-4 text-sm text-paper-dim">
                Albüm deposu henüz yapılandırılmadı; fotoğraflar görünür, anılar kapalı.
              </div>
            )}
            {error && (
              <div className="mx-auto mt-6 max-w-3xl rounded-2xl border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-200">
                {error}
              </div>
            )}

            <section className="relative mt-6">
              <div className="relative grid overflow-hidden rounded-[1.7rem] border border-[#bcae98] bg-[#efe6d6] text-[#241b12] shadow-[0_30px_80px_rgba(0,0,0,0.45)] [perspective:1800px] lg:grid-cols-2">
                <div className="relative flex min-h-[46vh] items-center justify-center bg-[#f8f2e7] p-4 sm:p-7 lg:min-h-[68vh]">
                  {page?.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={page.imageUrl}
                      alt={page.title}
                      className="max-h-[54vh] w-full object-contain shadow-[0_12px_30px_rgba(60,40,20,0.18)] lg:max-h-[60vh]"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-[#8d7c65]">
                      <ImageIcon className="h-10 w-10" aria-hidden="true" />
                      <span className="text-sm">Görsel yok</span>
                    </div>
                  )}
                  {hasNext && (
                    <button
                      type="button"
                      onClick={() => turn(1)}
                      disabled={Boolean(flip)}
                      aria-label="Sonraki sayfa"
                      className="absolute inset-0 z-10 cursor-e-resize disabled:cursor-default"
                    />
                  )}
                  <span className="pointer-events-none absolute bottom-2 left-4 z-20 font-serif text-xs text-[#8d7c65]">
                    {spread + 1}
                  </span>
                </div>

                <div className="relative flex flex-col justify-between gap-5 border-t border-[#d8cbb6] bg-[#f3ebdd] p-5 sm:p-8 lg:border-l lg:border-t-0">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#9a6a35]">
                      {page?.photoId ? "Arşiv fotoğrafı" : "Yeni anı"}
                    </p>
                    <h2 className="mt-2 line-clamp-2 font-serif text-2xl leading-tight text-[#2a1d12] sm:text-3xl">
                      {page ? page.title : "Albüm boş"}
                    </h2>

                    {page?.memories.length ? (
                      <div className="mt-5 max-h-[34vh] space-y-4 overflow-y-auto pr-1">
                        {page.memories.map((memory) => (
                          <article key={memory.id} className="border-t border-[#d8cbb6] pt-3 first:border-0 first:pt-0">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <p className="font-medium text-[#2a1d12]">{memory.name}</p>
                              <p className="text-[11px] text-[#8d7c65]">
                                {memory.graduationYear ? `${memory.graduationYear} mezunu` : formatDate(memory.createdAt)}
                              </p>
                            </div>
                            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#5c4b38]">
                              {memory.message}
                            </p>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-5 text-sm leading-relaxed text-[#7b6a55]">
                        Bu fotoğrafa henüz bir anı eklenmemiş. İlk anıyı sen bırakabilirsin.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {page?.photoId && (
                      <Link
                        href={`/album/yeni?photo=${encodeURIComponent(page.photoId)}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#2a1d12] px-4 text-xs font-medium text-[#f8f2e7] transition-colors hover:bg-[#44301e]"
                      >
                        <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                        Bu fotoğrafa anı ekle
                      </Link>
                    )}
                    {!page?.photoId && page && (
                      <Link
                        href="/album/yeni"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#2a1d12]/30 px-4 text-xs text-[#2a1d12] transition-colors hover:bg-[#2a1d12] hover:text-[#f8f2e7]"
                      >
                        Kendi fotoğrafınla anı ekle
                      </Link>
                    )}
                    <span className="ml-auto font-serif text-xs text-[#8d7c65]">
                      {spread + 1} / {pages.length}
                    </span>
                  </div>
                </div>

                {flip && flipPage && (
                  <div
                    aria-hidden="true"
                    className={`book-page-flip ${
                      flip === "next" ? "book-page-flip-next" : "book-page-flip-previous"
                    }`}
                  >
                    {flip === "previous" && flipPage.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={flipPage.imageUrl}
                        alt=""
                        className="h-full w-full object-contain p-6"
                      />
                    ) : (
                      <div className="flex h-full flex-col justify-center p-6 sm:p-8">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-[#9a6a35]">
                          Arşiv fotoğrafı
                        </p>
                        <p className="mt-2 line-clamp-3 font-serif text-2xl leading-tight text-[#2a1d12]">
                          {flipPage.title}
                        </p>
                        <p className="mt-4 line-clamp-5 text-sm leading-relaxed text-[#5c4b38]">
                          {flipPage.memories[0]?.message ??
                            "Bu sayfa çevriliyor…"}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => turn(-1)}
                  disabled={!hasPrevious || Boolean(flip)}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-sm text-paper-dim transition-colors hover:border-accent hover:text-paper disabled:opacity-30"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Önceki
                </button>
                <p className="hidden text-[11px] uppercase tracking-[0.16em] text-muted sm:block">
                  Sayfaya tıkla veya ok tuşlarını kullan
                </p>
                <button
                  type="button"
                  onClick={() => turn(1)}
                  disabled={!hasNext || Boolean(flip)}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-ink transition-colors hover:bg-accent-strong disabled:opacity-30"
                >
                  Sonraki
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </section>
          </>
        )}

        <footer className="mt-10 border-t border-line pt-5 text-[11px] text-muted">
          BAL Arşiv 360 · Anılar moderasyon sonrası yayınlanır.{" "}
          <Link href="/album/yeni" className="underline-offset-4 hover:text-paper hover:underline">
            Anı bırak
          </Link>
        </footer>
      </div>
    </main>
  );
}
