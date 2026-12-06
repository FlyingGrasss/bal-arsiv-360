"use client";

/* eslint-disable @next/next/no-img-element -- Archive thumbnails are fixed derivatives, not responsive page images. */

import { ArrowLeft, ChevronDown, Images, Tags } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { DotDensityChart } from "@/components/archive/DotDensityChart";
import { CatalogLightbox } from "@/components/archive/CatalogLightbox";
import {
  archiveCatalog,
  defaultAssignments,
  getPhotoCounts,
  type ArchiveCatalogEntry,
} from "@/lib/archive-catalog";
import { locations } from "@/lib/tour-data";

type GalleryFilter = "all" | "unassigned" | number;

function getLocationName(entry: ArchiveCatalogEntry): string {
  const assignment = defaultAssignments[entry.id];

  if (typeof assignment === "number" && locations[assignment]) {
    return locations[assignment].name.tr;
  }

  return "Atanmamış";
}

function filterButtonClass(active: boolean): string {
  return [
    "h-9 rounded-md px-3 text-xs font-medium transition-colors",
    active
      ? "bg-paper text-ink"
      : "text-paper-dim hover:bg-ink-raised hover:text-paper",
  ].join(" ");
}

export function ArchiveHub() {
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [activeEntry, setActiveEntry] = useState<ArchiveCatalogEntry | null>(
    null,
  );

  const counts = useMemo(() => getPhotoCounts(defaultAssignments), []);

  const assignedCount = useMemo(
    () =>
      archiveCatalog.reduce(
        (total, entry) =>
          typeof defaultAssignments[entry.id] === "number"
            ? total + 1
            : total,
        0,
      ),
    [],
  );
  const unassignedCount = archiveCatalog.length - assignedCount;

  const filteredEntries = useMemo(
    () =>
      archiveCatalog.filter((entry) => {
        const assignment = defaultAssignments[entry.id];

        if (filter === "all") return true;
        if (filter === "unassigned") return typeof assignment !== "number";
        return assignment === filter;
      }),
    [filter],
  );

  const selectValue = filter === "unassigned" ? "all" : String(filter);

  const handleLocationChange = (value: string) => {
    setFilter(value === "all" ? "all" : Number(value));
  };

  return (
    <main className="min-h-dvh bg-ink text-paper">
      <div className="mx-auto max-w-[80rem] px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <header>
          <div className="flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-accent-strong">
                <Images className="h-3.5 w-3.5" aria-hidden="true" />
                BAL Arşiv 360
              </p>
              <h1 className="mt-2 font-serif text-3xl leading-tight text-paper sm:text-4xl">
                Arşiv Galerisi
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper-dim">
                Arşivdeki tüm fotoğrafları tek galeride gezinin. Noktalama
                haritası, her karenin okulun hangi konumuna ait olduğunu
                gösterir.
              </p>
            </div>

            <nav
              aria-label="Arşiv bağlantıları"
              className="flex flex-wrap items-center gap-2"
            >
              <Link
                href="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-ink-soft px-3 text-xs font-medium text-paper-dim transition-colors hover:border-line-strong hover:text-paper"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                360° tura dön
              </Link>
              <Link
                href="/etiketle"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-ink transition-colors hover:bg-accent-strong"
              >
                <Tags className="h-3.5 w-3.5" aria-hidden="true" />
                Fotoğrafları etiketle
              </Link>
            </nav>
          </div>

          <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
            <div className="flex items-baseline gap-2">
              <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                Toplam
              </dt>
              <dd className="font-serif text-xl tabular-nums text-paper">
                {archiveCatalog.length}
              </dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                Atanmış
              </dt>
              <dd className="font-serif text-xl tabular-nums text-accent-strong">
                {assignedCount}
              </dd>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                Atanmamış
              </dt>
              <dd className="font-serif text-xl tabular-nums text-paper">
                {unassignedCount}
              </dd>
            </div>
          </dl>
        </header>

        <div className="mt-10">
          <DotDensityChart
            assignments={defaultAssignments}
            onOpen={setActiveEntry}
          />
        </div>

        <section aria-labelledby="gallery-title" className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="gallery-title"
              className="font-serif text-xl text-paper sm:text-2xl"
            >
              Galeri
            </h2>
            <p
              aria-live="polite"
              className="text-xs tabular-nums text-muted"
            >
              {filteredEntries.length} / {archiveCatalog.length} fotoğraf
            </p>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3 border-y border-line py-3">
            <div
              role="group"
              aria-label="Fotoğraf durumu"
              className="inline-flex rounded-lg border border-line bg-ink-soft p-0.5"
            >
              <button
                type="button"
                onClick={() => setFilter("all")}
                aria-pressed={filter === "all"}
                className={filterButtonClass(filter === "all")}
              >
                Tümü
              </button>
              <button
                type="button"
                onClick={() => setFilter("unassigned")}
                aria-pressed={filter === "unassigned"}
                className={filterButtonClass(filter === "unassigned")}
              >
                Atanmamış
              </button>
            </div>

            <label
              htmlFor="archive-location-filter"
              className="flex items-center gap-2 text-xs font-medium text-muted"
            >
              Konum
              <span className="relative">
                <select
                  id="archive-location-filter"
                  value={selectValue}
                  onChange={(event) =>
                    handleLocationChange(event.target.value)
                  }
                  className="h-9 min-w-52 cursor-pointer appearance-none rounded-lg border border-line bg-ink-soft pl-3 pr-9 text-xs font-medium text-paper transition-colors hover:border-line-strong [&>option]:bg-ink [&>option]:text-paper"
                >
                  <option value="all">Tüm konumlar</option>
                  {locations.map((location, index) => (
                    <option key={location.panoramaId} value={index}>
                      {location.name.tr} ({counts.get(index)?.length ?? 0})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
              </span>
            </label>
          </div>

          {filteredEntries.length > 0 ? (
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-6">
              {filteredEntries.map((entry) => {
                const locationName = getLocationName(entry);

                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => setActiveEntry(entry)}
                      className="group flex h-full w-full flex-col overflow-hidden rounded-lg border border-line bg-ink-soft text-left transition-colors hover:border-line-strong focus-visible:border-accent"
                    >
                      <img
                        src={entry.thumb}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5 p-2.5">
                        <span
                          className="w-full truncate text-xs font-medium text-paper"
                          title={entry.title}
                        >
                          {entry.title}
                        </span>
                        <span
                          className={[
                            "w-full truncate text-[10px]",
                            locationName === "Atanmamış"
                              ? "text-muted"
                              : "text-accent-strong",
                          ].join(" ")}
                          title={locationName}
                        >
                          {locationName}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-line-strong bg-ink-soft px-4 py-10 text-center">
              <p className="text-sm text-paper-dim">
                {filter === "unassigned"
                  ? "Atanmamış fotoğraf kalmadı."
                  : "Bu konumda henüz fotoğraf yok."}
              </p>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="mt-3 text-xs font-medium text-accent-strong underline decoration-accent/50 underline-offset-4 transition-colors hover:text-accent"
              >
                Tüm fotoğrafları göster
              </button>
            </div>
          )}
        </section>
      </div>

      {activeEntry ? (
        <CatalogLightbox
          entry={activeEntry}
          locationName={getLocationName(activeEntry)}
          onClose={() => setActiveEntry(null)}
        />
      ) : null}
    </main>
  );
}
