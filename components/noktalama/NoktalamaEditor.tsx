"use client";

import Link from "next/link";
import { Check, Copy, RotateCcw, Undo2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { archivePhotos } from "@/content/archive-photos";
import { locations } from "@/lib/tour-data";
import { useProgressivePanorama } from "@/components/panorama/useProgressivePanorama";
import { NoktalamaViewer } from "@/components/noktalama/NoktalamaViewer";
import {
  fitPlanarQuad,
  measureStitchedQuad,
  type StitchedCorner,
  type StitchedCorners,
} from "@/lib/stitched-photo";

function normalizeCorner(point: { x: number; y: number; z: number }): StitchedCorner {
  const length = Math.hypot(point.x, point.y, point.z) || 1;
  return {
    x: point.x / length,
    y: point.y / length,
    z: point.z / length,
  };
}

function formatCorner(corner: StitchedCorner): string {
  return `{ x: ${corner.x.toFixed(4)}, y: ${corner.y.toFixed(4)}, z: ${corner.z.toFixed(4)} }`;
}

const cornerLabels = ["TL", "TR", "BR", "BL"] as const;

export function NoktalamaEditor() {
  const initial = archivePhotos[0];
  const [photoId, setPhotoId] = useState(initial.id);
  const [locationIndex, setLocationIndex] = useState(initial.location);
  const [points, setPoints] = useState<StitchedCorner[]>([]);
  const [copied, setCopied] = useState(false);

  const photo = archivePhotos.find((entry) => entry.id === photoId) ?? initial;
  const location = locations[locationIndex] ?? locations[0];
  const { texture, textureId, error, retry } = useProgressivePanorama(
    location.panoramaId,
  );
  const ready = textureId === location.panoramaId;

  const fitted = useMemo(
    () => (points.length === 4 ? fitPlanarQuad(points as StitchedCorners) : null),
    [points],
  );

  const metrics = useMemo(
    () => (fitted ? measureStitchedQuad(fitted.corners) : null),
    [fitted],
  );

  const aspectDelta = metrics
    ? Math.abs(metrics.aspect - photo.aspect) / Math.max(photo.aspect, 0.001)
    : 0;

  const snippet = useMemo(() => {
    if (points.length !== 4 || !fitted) {
      return null;
    }

    return [
      "stitched: {",
      "  corners: [",
      ...points.map((point) => `    ${formatCorner(point)},`),
      "  ],",
      "},",
    ].join("\n");
  }, [fitted, points]);

  const changePhoto = (nextId: string) => {
    const next = archivePhotos.find((entry) => entry.id === nextId);
    if (!next) return;

    setPhotoId(next.id);
    setLocationIndex(next.location);
    setPoints(next.stitched ? next.stitched.corners.map(normalizeCorner) : []);
    setCopied(false);
  };

  const changeLocation = (nextIndex: number) => {
    setLocationIndex(nextIndex);
    setPoints([]);
    setCopied(false);
  };

  const handlePick = useCallback((point: { x: number; y: number; z: number }) => {
    setPoints((current) => {
      if (current.length >= 4) {
        return current;
      }
      return [...current, normalizeCorner(point)];
    });
    setCopied(false);
  }, []);

  const copySnippet = () => {
    if (!snippet || (points.length === 4 && !fitted)) return;

    if (!navigator.clipboard?.writeText) {
      return;
    }

    void navigator.clipboard.writeText(snippet)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {});
  };

  return (
    <div className="min-h-dvh bg-ink text-paper">
      <header className="border-b border-line px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className="text-xs font-medium uppercase tracking-[0.16em] text-accent-strong">
              ← Tura dön
            </Link>
            <h1 className="mt-1 font-serif text-2xl leading-tight sm:text-3xl">
              Noktalama — Arşiv Hizalaması
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-paper-dim">
              Eski fotoğrafın dört köşesini panoramada <span className="text-paper">aynı düz
              yüzeyde</span> işaretle; fotoğraf o yüzeye perspektifli olarak otursun.
              Boşlukta işaretlersen fotoğraf havada durur.
            </p>
          </div>
          <span className="rounded-full border border-line bg-ink-soft px-3 py-1 text-xs text-muted">
            iç araç · yayına kapalı
          </span>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(300px,380px)_1fr]">
        <aside className="space-y-3">
          <div className="grid gap-2 rounded-xl border border-line bg-ink-soft p-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => changePhoto("yemekhane-toren")}
                className="rounded-full border border-line bg-ink px-2.5 py-1 text-[10px] text-paper-dim transition-colors hover:border-line-strong hover:text-paper"
              >
                Örnek: Tören Alanı
              </button>
              <button
                type="button"
                onClick={() => changePhoto("derslik")}
                className="rounded-full border border-line bg-ink px-2.5 py-1 text-[10px] text-paper-dim transition-colors hover:border-line-strong hover:text-paper"
              >
                Örnek: Derslik
              </button>
            </div>
            <label className="grid gap-1 text-xs text-paper-dim">
              Arşiv fotoğrafı
              <select
                value={photoId}
                onChange={(event) => changePhoto(event.target.value)}
                className="h-9 rounded-md border border-line bg-ink px-2 text-sm text-paper"
              >
                {archivePhotos.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.title.tr}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-xs text-paper-dim">
              Panorama konumu
              <select
                value={locationIndex}
                onChange={(event) => changeLocation(Number(event.target.value))}
                className="h-9 rounded-md border border-line bg-ink px-2 text-sm text-paper"
              >
                {locations.map((entry, index) => (
                  <option key={`${entry.panoramaId}-${index}`} value={index}>
                    {index} · {entry.name.tr}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-line bg-ink-soft p-3">
            <p className="text-xs text-paper-dim">Fotoğrafın dört köşesi</p>
            <div className="relative mt-2 overflow-hidden rounded-md border border-line bg-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element -- fixed archive derivative */}
              <img
                src={photo.image}
                alt={photo.title.tr}
                className="mx-auto max-h-[34dvh] w-full object-contain"
              />
              {cornerLabels.map((label, index) => (
                <span
                  key={label}
                  className={[
                    "absolute rounded bg-ink/80 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-accent-strong",
                    index === 0 ? "left-1.5 top-1.5" : "",
                    index === 1 ? "right-1.5 top-1.5" : "",
                    index === 2 ? "bottom-1.5 right-1.5" : "",
                    index === 3 ? "bottom-1.5 left-1.5" : "",
                  ].join(" ")}
                >
                  {label}
                </span>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Panoramada aynı dört köşeyi <span className="text-paper">TL → TR → BR → BL</span>{" "}
              sırasıyla tıkla. Köşe payı olan taramalarda fotoğrafın içeriğini hedefle.
            </p>
          </div>

          <div className="rounded-xl border border-line bg-ink-soft p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-paper-dim">
                İşaretlenen: <span className="text-paper">{points.length}/4</span>
              </p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPoints((current) => current.slice(0, -1))}
                  disabled={points.length === 0}
                  className="inline-flex h-7 items-center gap-1 rounded border border-line bg-ink px-2 text-[10px] text-paper-dim disabled:opacity-40"
                >
                  <Undo2 className="h-3 w-3" /> Geri
                </button>
                <button
                  type="button"
                  onClick={() => setPoints([])}
                  disabled={points.length === 0}
                  className="inline-flex h-7 items-center gap-1 rounded border border-line bg-ink px-2 text-[10px] text-paper-dim disabled:opacity-40"
                >
                  <RotateCcw className="h-3 w-3" /> Sıfırla
                </button>
              </div>
            </div>

            <ul className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
              {cornerLabels.map((label, index) => (
                <li
                  key={label}
                  className="flex items-center justify-between rounded border border-line bg-ink px-2 py-1 text-paper-dim"
                >
                  <span>{index + 1} · {label}</span>
                  <span className={points[index] ? "text-accent-strong" : "text-muted"}>
                    {points[index] ? "hazır" : "bekliyor"}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {points.length === 4 && !fitted ? (
            <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-3 text-[11px] text-red-200">
              Dört köşe geçerli bir düzlem oluşturmuyor. Köşeleri aynı yüzeyde ve
              TL → TR → BR → BL sırasıyla yeniden işaretle.
            </div>
          ) : metrics && fitted ? (
            <div className="rounded-xl border border-line bg-ink-soft p-3 text-[11px]">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-muted">Yatay</p>
                  <p className="mt-0.5 font-medium">{metrics.widthDeg.toFixed(1)}°</p>
                </div>
                <div>
                  <p className="text-muted">Dikey</p>
                  <p className="mt-0.5 font-medium">{metrics.heightDeg.toFixed(1)}°</p>
                </div>
                <div>
                  <p className="text-muted">Oran</p>
                  <p className="mt-0.5 font-medium">{metrics.aspect.toFixed(2)}</p>
                </div>
              </div>
              <p className="mt-2 text-muted">
                Fotoğraf oranı: {photo.aspect.toFixed(2)}
                {aspectDelta > 0.35 ? (
                  <span className="ml-1 text-amber-300">
                    · oran %{Math.round(aspectDelta * 100)} sapıyor
                  </span>
                ) : null}
              </p>
              <p className="mt-1 text-muted">
                Düzlem sapması: {fitted.planeDeviationDeg.toFixed(1)}°
                {fitted.planeDeviationDeg > 12 ? (
                  <span className="ml-1 text-amber-300">
                    · köşeler aynı yüzeyde değil
                  </span>
                ) : null}
              </p>
              {fitted.reordered ? (
                <p className="mt-1 text-amber-300">
                  Köşe sırası otomatik düzeltildi.
                </p>
              ) : null}
              {!metrics.convex ? (
                <p className="mt-1 text-red-300">
                  Köşeler iç içe; TL → TR → BR → BL sırasını kontrol et.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="rounded-xl border border-line bg-ink-soft p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-paper-dim">Veri snippet&apos;i</p>
              <button
                type="button"
                onClick={copySnippet}
                disabled={!snippet}
                className="inline-flex h-7 items-center gap-1 rounded border border-line bg-ink px-2 text-[10px] text-paper-dim disabled:opacity-40"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? "Kopyalandı" : "Kopyala"}
              </button>
            </div>
            <pre
              id="stitched-snippet"
              className="mt-2 max-h-44 select-text overflow-auto whitespace-pre rounded-md border border-line bg-ink p-2 font-mono text-[10px] leading-relaxed text-paper-dim"
            >
              {snippet
                ?? (points.length === 4
                  ? "Köşeler geçersiz; snippet üretilmedi."
                  : "Dört nokta işaretlendiğinde snippet burada görünür.")}
            </pre>
            <p className="mt-1.5 text-[10px] text-muted">
              {photo.id} · location {locationIndex} · content/archive-photos.ts
            </p>
          </div>
        </aside>

        <section className="relative min-h-[420px] overflow-hidden rounded-xl border border-line bg-black/40">
          <NoktalamaViewer
            texture={texture}
            rotation={location.panoramaRotation ?? [0, 0, 0]}
            initialTarget={location.initialCameraTarget ?? [0, 0, 0]}
            resetKey={location.panoramaId}
            canPick={ready}
            photo={photo}
            points={points}
            onPick={handlePick}
          />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-black/60 to-transparent p-3">
            <p className="max-w-md rounded-md bg-black/45 px-2.5 py-1.5 text-[11px] leading-relaxed text-paper">
              Panoramayı sürükle; köşeleri <span className="text-accent-strong">TL → TR → BR → BL</span>{" "}
              sırasıyla tıkla. Yakınlaşmak için tekerlek veya çift tık.
            </p>
            <span className="rounded-full bg-black/45 px-2.5 py-1 text-[10px] text-paper-dim">
              {points.length}/4
            </span>
          </div>

          {!ready && !error ? (
            <div className="absolute inset-0 flex items-center justify-center bg-ink/90">
              <span className="h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            </div>
          ) : null}

          {error ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink/90">
              <p className="text-sm text-paper-dim">Panorama yüklenemedi.</p>
              <button
                type="button"
                onClick={retry}
                className="rounded-full border border-line bg-ink-soft px-4 py-1.5 text-xs text-paper"
              >
                Tekrar dene
              </button>
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
