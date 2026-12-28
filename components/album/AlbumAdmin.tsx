"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, KeyRound, RefreshCw, Trash2, X } from "lucide-react";

import { AlbumHeader } from "@/components/album/AlbumHeader";
import type { AlbumMemory, AlbumStatus } from "@/lib/album";

const KEY_STORAGE = "bal-album-admin-key";

const statusLabels: Record<AlbumStatus, string> = {
  pending: "Bekliyor",
  approved: "Yayında",
  rejected: "Reddedildi",
};

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

export function AlbumAdmin() {
  const [adminKey, setAdminKey] = useState("");
  const [memories, setMemories] = useState<AlbumMemory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(
    async (key: string) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/album/admin", {
          headers: { "x-album-key": key },
          cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error ?? "Liste yüklenemedi.");
        }
        setMemories(data.memories ?? []);
        window.sessionStorage.setItem(KEY_STORAGE, key);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Liste yüklenemedi.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const saved = window.sessionStorage.getItem(KEY_STORAGE);
    if (!saved) {
      return;
    }
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setAdminKey(saved);
      void load(saved);
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const updateStatus = async (id: string, status: AlbumStatus) => {
    setBusyId(id);
    setError(null);
    try {
      const response = await fetch(`/api/album/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json", "x-album-key": adminKey },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error ?? "Güncellenemedi.");
      setMemories((current) =>
        current.map((memory) =>
          memory.id === id
            ? { ...memory, status: data.memory.status, approvedAt: data.memory.approvedAt }
            : memory,
        ),
      );
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Güncellenemedi.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("Bu anıyı ve fotoğrafını kalıcı olarak silmek istiyor musun?")) {
      return;
    }
    setBusyId(id);
    setError(null);
    try {
      const response = await fetch(`/api/album/${id}`, {
        method: "DELETE",
        headers: { "x-album-key": adminKey },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error ?? "Silinemedi.");
      setMemories((current) => current.filter((memory) => memory.id !== id));
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Silinemedi.");
    } finally {
      setBusyId(null);
    }
  };

  const pending = memories.filter((memory) => memory.status === "pending").length;
  const ordered = [...memories].sort((first, second) => {
    const rank = { pending: 0, approved: 1, rejected: 2 };
    return rank[first.status] - rank[second.status] || second.createdAt.localeCompare(first.createdAt);
  });

  return (
    <main className="min-h-screen bg-ink px-5 py-6 text-paper sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <AlbumHeader />
        <section className="flex flex-wrap items-end justify-between gap-4 border-b border-line py-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-accent">Yönetim</p>
            <h1 className="mt-2 font-serif text-3xl text-paper">Anı moderasyonu</h1>
            <p className="mt-2 text-sm text-paper-dim">
              {pending} gönderi onay bekliyor. Onaylanan anılar albümde yayınlanır.
            </p>
          </div>
          <form
            className="flex w-full max-w-sm items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void load(adminKey.trim());
            }}
          >
            <label className="sr-only" htmlFor="album-admin-key">
              Yönetici anahtarı
            </label>
            <div className="relative flex-1">
              <KeyRound
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="album-admin-key"
                type="password"
                value={adminKey}
                onChange={(event) => setAdminKey(event.target.value)}
                placeholder="Yönetici anahtarı"
                className="h-10 w-full rounded-full border border-line bg-ink-soft pl-9 pr-3 text-sm text-paper outline-none focus:border-accent"
              />
            </div>
            <button
              type="submit"
              disabled={!adminKey.trim() || loading}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-sm font-medium text-ink transition-colors hover:bg-accent-strong disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
              Aç
            </button>
          </form>
        </section>

        {error && (
          <div role="alert" className="mt-6 rounded-2xl border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {!loading && memories.length === 0 && !error && (
          <div className="mt-8 rounded-2xl border border-dashed border-line-strong p-8 text-sm text-paper-dim">
            Anahtarı girip listeyi aç. Henüz yüklenmiş bir anı yoksa burada görünecek.
          </div>
        )}

        <div className="mt-6 space-y-4">
          {ordered.map((memory) => (
            <article
              key={memory.id}
              className="grid gap-4 rounded-2xl border border-line bg-ink-soft p-4 sm:grid-cols-[160px_1fr]"
            >
              <div className="overflow-hidden rounded-xl bg-ink-raised">
                {memory.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={memory.imageUrl}
                    alt={memory.name}
                    className="h-40 w-full object-cover sm:h-full"
                  />
                ) : (
                  <div className="flex h-40 items-center justify-center text-xs text-muted sm:h-full">
                    Fotoğraf yok
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-lg text-paper">{memory.name}</h2>
                  {memory.graduationYear && (
                    <span className="text-[11px] text-accent">{memory.graduationYear}</span>
                  )}
                  <span className="text-[11px] text-muted">
                    {memory.photoId ? `Albüm: ${memory.photoId}` : "Kendi fotoğrafı"}
                  </span>
                  <span className="rounded-full border border-line-strong px-2 py-0.5 text-[10px] uppercase tracking-wide text-paper-dim">
                    {statusLabels[memory.status]}
                  </span>
                  <span className="text-[11px] text-muted">{formatDate(memory.createdAt)}</span>
                </div>
                <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-paper-dim">
                  {memory.message}
                </p>
                {(memory.photoPlace || memory.photoDate || memory.photoDetails) && (
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs text-paper-dim">
                    {memory.photoPlace && (
                      <>
                        <dt className="text-muted">Yer</dt>
                        <dd className="break-words">{memory.photoPlace}</dd>
                      </>
                    )}
                    {memory.photoDate && (
                      <>
                        <dt className="text-muted">Tarih</dt>
                        <dd className="break-words">{memory.photoDate}</dd>
                      </>
                    )}
                    {memory.photoDetails && (
                      <>
                        <dt className="text-muted">Ayrıntı</dt>
                        <dd className="whitespace-pre-line break-words">{memory.photoDetails}</dd>
                      </>
                    )}
                  </dl>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void updateStatus(memory.id, "approved")}
                    disabled={busyId === memory.id || memory.status === "approved"}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-700 px-3 text-xs font-medium text-white transition-colors hover:bg-emerald-600 disabled:opacity-40"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Onayla
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateStatus(memory.id, "rejected")}
                    disabled={busyId === memory.id || memory.status === "rejected"}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-line-strong px-3 text-xs text-paper-dim transition-colors hover:border-red-700 hover:text-red-200 disabled:opacity-40"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Reddet
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(memory.id)}
                    disabled={busyId === memory.id}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-line-strong px-3 text-xs text-paper-dim transition-colors hover:border-red-700 hover:text-red-200 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Sil
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <footer className="mt-10 border-t border-line pt-5 text-[11px] text-muted">
          <Link href="/album" className="underline-offset-4 hover:text-paper hover:underline">
            Albüme dön
          </Link>
          {" · "}Yönetici anahtarı yalnızca bu sekmede saklanır.
        </footer>
      </div>
    </main>
  );
}
