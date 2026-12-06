import catalogJson from "@/content/archive-catalog.json";
import assignmentsJson from "@/content/photo-locations.json";

export type ArchiveCatalogEntry = {
  id: string;
  sourceFile: string;
  title: string;
  image: string;
  preview: string;
  thumb: string;
  width: number;
  height: number;
  aspect: number;
  kind: "photo" | "logo" | "panel" | "scan";
};

export type ArchiveAssignment = number | "skipped";
export type ArchiveAssignments = Record<string, ArchiveAssignment>;

export const archiveCatalog = catalogJson as ArchiveCatalogEntry[];
export const defaultAssignments = assignmentsJson as ArchiveAssignments;

export const catalogById = new Map(archiveCatalog.map((entry) => [entry.id, entry]));

export function getArchiveEntry(id: string | null | undefined): ArchiveCatalogEntry | null {
  return id ? catalogById.get(id) ?? null : null;
}

export function getPhotoCounts(
  assignments: ArchiveAssignments,
): Map<number, ArchiveCatalogEntry[]> {
  const counts = new Map<number, ArchiveCatalogEntry[]>();
  for (const entry of archiveCatalog) {
    const assignment = assignments[entry.id];
    if (typeof assignment !== "number") {
      continue;
    }
    const list = counts.get(assignment) ?? [];
    list.push(entry);
    counts.set(assignment, list);
  }
  return counts;
}
