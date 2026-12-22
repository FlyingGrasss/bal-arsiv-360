import placementsJson from "@/content/photo-placements-v2.json";
import type { ArchivePhoto } from "@/content/archive-photos";
import { archiveCatalog } from "@/lib/archive-catalog";

type Placement = {
  photoId: string;
  location: number;
  corners: [{ x: number; y: number; z: number }, { x: number; y: number; z: number }, { x: number; y: number; z: number }, { x: number; y: number; z: number }];
  opacity?: number;
};

export const archivePlacements: ArchivePhoto[] = (placementsJson.placements as Placement[]).flatMap(
  placement => {
    const entry = archiveCatalog.find(item => item.id === placement.photoId);
    if (!entry) {
      return [];
    }

    return [
      {
        id: placement.photoId,
        location: placement.location,
        image: entry.image,
        aspect: entry.aspect,
        title: { tr: entry.title, en: entry.title },
        year: "",
        note: { tr: "", en: "" },
        stitched: {
          corners: placement.corners,
          opacity: placement.opacity ?? 0.94,
        },
      },
    ];
  },
);
