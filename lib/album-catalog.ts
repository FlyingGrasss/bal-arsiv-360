import { archiveCatalog, defaultAssignments } from "@/lib/archive-catalog";

const primary = archiveCatalog.filter(
  (entry) => entry.kind === "photo" && typeof defaultAssignments[entry.id] === "number",
);
const primaryIds = new Set(primary.map((entry) => entry.id));
const remaining = archiveCatalog.filter((entry) => !primaryIds.has(entry.id));
const extraLogos = new Set(["f002", "f003", "f004", "f005", "f006", "f007"]);
const nonLogos = remaining.filter(
  (entry) => entry.kind !== "logo" && !extraLogos.has(entry.id),
);
const logos = remaining.filter(
  (entry) => entry.kind === "logo" || extraLogos.has(entry.id),
);

/** Assigned photos first, then every other non-logo image, then logos at the end. */
export const albumCatalog = [...primary, ...nonLogos, ...logos];
