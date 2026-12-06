"use client";

import Link from "next/link";
import { useMemo } from "react";

import {
  getPhotoCounts,
  type ArchiveAssignments,
  type ArchiveCatalogEntry,
} from "@/lib/archive-catalog";
import { locations } from "@/lib/tour-data";

const MAX_DOTS_PER_ROW = 40;

type DensityRow = {
  locationIndex: number;
  locationName: string;
  photos: ArchiveCatalogEntry[];
};

export function DotDensityChart({
  assignments,
  onOpen,
}: {
  assignments: ArchiveAssignments;
  onOpen: (entry: ArchiveCatalogEntry) => void;
}) {
  const rows = useMemo<DensityRow[]>(() => {
    const counts = getPhotoCounts(assignments);

    return Array.from(counts.entries())
      .map(([locationIndex, photos]) => ({
        locationIndex,
        locationName: locations[locationIndex]?.name.tr,
        photos,
      }))
      .filter(
        (row): row is DensityRow =>
          typeof row.locationName === "string" && row.photos.length > 0,
      )
      .sort(
        (left, right) =>
          right.photos.length - left.photos.length ||
          left.locationIndex - right.locationIndex,
      );
  }, [assignments]);

  return (
    <section aria-labelledby="dot-density-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2
          id="dot-density-title"
          className="font-serif text-xl text-paper sm:text-2xl"
        >
          Noktalama — konum yoğunluğu
        </h2>
        <span className="text-xs tabular-nums text-muted">
          {rows.length} konumda fotoğraf
        </span>
      </div>
      <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">
        Her nokta bir arşiv fotoğrafıdır; satırlar konumları gösterir ve
        fotoğraf sayısına göre çoktan aza sıralanır.
      </p>

      {rows.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-line-strong bg-ink-soft px-4 py-5">
          <p className="text-sm text-paper-dim">
            Henüz hiçbir fotoğraf bir konuma atanmamış. Etiketleme aracıyla
            fotoğrafları okul konumlarıyla eşleştirin.
          </p>
          <Link
            href="/etiketle"
            className="mt-3 inline-flex text-sm font-medium text-accent-strong underline decoration-accent/50 underline-offset-4 transition-colors hover:text-accent"
          >
            Fotoğrafları etiketle
          </Link>
        </div>
      ) : (
        <ul className="mt-4 border-t border-line">
          {rows.map((row) => {
            const hiddenCount = row.photos.length - MAX_DOTS_PER_ROW;

            return (
              <li
                key={row.locationIndex}
                className="grid gap-1.5 border-b border-line py-2.5 sm:grid-cols-[minmax(0,13rem)_3rem_minmax(0,1fr)] sm:items-start sm:gap-3"
              >
                <div className="flex items-baseline justify-between gap-2 sm:block">
                  <span
                    className="truncate text-sm font-medium text-paper"
                    title={row.locationName}
                  >
                    {row.locationName}
                  </span>
                  <span className="text-xs tabular-nums text-muted sm:hidden">
                    {row.photos.length}
                  </span>
                </div>
                <span className="hidden text-xs tabular-nums text-accent-strong sm:block">
                  {row.photos.length}
                </span>
                <div className="flex flex-wrap items-center gap-0.5">
                  {row.photos.slice(0, MAX_DOTS_PER_ROW).map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => onOpen(photo)}
                      title={photo.title}
                      aria-label={`${photo.title}, ${row.locationName} fotoğrafını aç`}
                      className="group flex h-5 w-5 items-center justify-center rounded-full transition-colors hover:bg-accent/20 focus-visible:bg-accent/20"
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full bg-accent transition-colors group-hover:bg-accent-strong"
                      />
                    </button>
                  ))}
                  {hiddenCount > 0 ? (
                    <span className="ml-1 text-[11px] font-medium tabular-nums text-muted">
                      <span aria-hidden="true">+{hiddenCount}</span>
                      <span className="sr-only">
                        {hiddenCount} fotoğraf daha
                      </span>
                    </span>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
