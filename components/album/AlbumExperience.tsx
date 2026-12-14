"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ImageIcon, PenLine } from "lucide-react";

import { AlbumHeader } from "@/components/album/AlbumHeader";
import type { AlbumMemory } from "@/lib/album";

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

function MemoryCard({ memory }: { memory: AlbumMemory }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-ink-soft">
      {memory.imageUrl ? (
        <div className="aspect-[4/3] overflow-hidden bg-ink-raised">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={memory.imageUrl}
            alt={memory.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
      ) : (
        <div className="flex aspect-[4/3] items-center justify-center bg-ink-raised text-line-strong">
          <ImageIcon className="h-8 w-8" aria-hidden="true" />
        </div>
      )}
      <div className="p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-lg text-paper">{memory.name}</h2>
          <span className="text-[11px] uppercase tracking-[0.14em] text-accent">
            {memory.graduationYear ? `${memory.graduationYear} mezunu` : "BAL anısı"}
          </span>
        </div>
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-paper-dim">
          {memory.message}
        </p>
        <p className="mt-4 text-[11px] text-muted">{formatDate(memory.createdAt)}</p>
      </div>
    </article>
  );
}

export function AlbumExperience() {
  const [memories, setMemories] = useState<AlbumMemory[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <main className="min-h-screen bg-ink px-5 py-6 text-paper sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <AlbumHeader />

        <section className="grid gap-6 border-b border-line py-10 sm:py-14 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-accent">
              BAL Anı Albümü
            </p>
            <h1 className="mt-3 font-serif text-4xl leading-tight text-paper sm:text-5xl">
              Mezunların anıları
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-paper-dim sm:text-base">
              Bornova Anadolu Lisesi&apos;nden geriye kalan fotoğraflar, hikâyeler ve
              küçük hatıralar. Sen de bir kare veya bir anı bırakabilirsin.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-ink-soft p-5 lg:items-end">
            <p className="text-sm text-paper-dim">
              {loading
                ? "Anılar yükleniyor…"
                : `${memories.length} yayınlanmış anı`}
            </p>
            <Link
              href="/album/yeni"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-ink transition-colors hover:bg-accent-strong"
            >
              <PenLine className="h-4 w-4" aria-hidden="true" />
              Anını bırak
            </Link>
            <p className="text-[11px] leading-relaxed text-muted lg:text-right">
              Gönderiler önce kontrol edilir; onaylandıktan sonra herkesin görebileceği
              şekilde yayınlanır.
            </p>
          </div>
        </section>

        {!configured && (
          <div className="mt-8 rounded-2xl border border-accent/30 bg-ink-soft p-5 text-sm text-paper-dim">
            Albüm deposu henüz yapılandırılmadı. Supabase bağlantısı eklendiğinde anılar
            burada görünecek.
          </div>
        )}

        {error && (
          <div className="mt-8 rounded-2xl border border-red-900/60 bg-red-950/30 p-5 text-sm text-red-200">
            {error}
          </div>
        )}

        {loading && !error && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((item) => (
              <div key={item} className="overflow-hidden rounded-2xl border border-line bg-ink-soft">
                <div className="aspect-[4/3] animate-pulse bg-ink-raised" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-1/2 animate-pulse rounded bg-ink-raised" />
                  <div className="h-3 w-full animate-pulse rounded bg-ink-raised" />
                  <div className="h-3 w-4/5 animate-pulse rounded bg-ink-raised" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && configured && memories.length === 0 && (
          <div className="mt-8 rounded-2xl border border-dashed border-line-strong p-10 text-center">
            <p className="font-serif text-xl text-paper">Henüz anı yok.</p>
            <p className="mt-2 text-sm text-paper-dim">
              İlk fotoğrafı veya hikâyeyi sen bırak.
            </p>
            <Link
              href="/album/yeni"
              className="mt-5 inline-flex h-10 items-center rounded-full border border-accent px-5 text-sm text-accent transition-colors hover:bg-accent hover:text-ink"
            >
              Anı bırak
            </Link>
          </div>
        )}

        {!loading && memories.length > 0 && (
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {memories.map((memory) => (
              <MemoryCard key={memory.id} memory={memory} />
            ))}
          </section>
        )}

        <footer className="mt-14 border-t border-line pt-5 text-[11px] text-muted">
          BAL Arşiv 360 · Anılar moderasyon sonrası yayınlanır.
        </footer>
      </div>
    </main>
  );
}
