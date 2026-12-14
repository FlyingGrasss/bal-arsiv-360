import { archiveCatalog, defaultAssignments } from "@/lib/archive-catalog";

const primary = archiveCatalog.filter(
  (entry) => entry.kind === "photo" && typeof defaultAssignments[entry.id] === "number",
);
const primaryIds = new Set(primary.map((entry) => entry.id));
const remaining = archiveCatalog.filter((entry) => !primaryIds.has(entry.id));

/** Existing assigned photos first, then every remaining catalog image. */
export const albumCatalog = [...primary, ...remaining];
