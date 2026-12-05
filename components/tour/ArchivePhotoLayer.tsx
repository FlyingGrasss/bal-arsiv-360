"use client";

import type { ArchivePhoto } from "@/content/archive-photos";
import { StitchedPhoto } from "@/components/tour/StitchedPhoto";
import { sanitizeStitchedCorners } from "@/lib/stitched-photo";

export function ArchivePhotoLayer({
  photos,
  onSelect,
}: {
  photos: ArchivePhoto[];
  onSelect: (photo: ArchivePhoto) => void;
}) {
  return (
    <group>
      {photos
        .filter((photo) => !photo.hidden && photo.stitched)
        .map((photo) => {
          const corners = sanitizeStitchedCorners(photo.stitched?.corners);
          if (!corners) {
            return null;
          }

          return (
            <StitchedPhoto
              key={photo.id}
              photo={photo}
              corners={corners}
              opacity={photo.stitched?.opacity}
              onSelect={onSelect}
            />
          );
        })}
    </group>
  );
}
