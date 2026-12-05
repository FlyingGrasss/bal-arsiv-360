"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { DoubleSide } from "three";
import type { ArchivePhoto } from "@/content/archive-photos";
import { getArchiveFeatherMap, useArchiveTexture } from "@/lib/archive-photo-texture";
import { markHotspotInteraction } from "@/lib/panorama-interaction";
import {
  createPlanarBorderGeometry,
  createPlanarStitchedGeometry,
  fitPlanarQuad,
  type StitchedCorners,
} from "@/lib/stitched-photo";

function previewUrl(image: string): string {
  return image.replace(/display\.webp$/, "preview.webp");
}

export function StitchedPhoto({
  photo,
  corners,
  onSelect,
  opacity = 0.96,
}: {
  photo: ArchivePhoto;
  corners: StitchedCorners;
  onSelect?: (photo: ArchivePhoto) => void;
  opacity?: number;
}) {
  const [hovered, setHovered] = useState(false);
  const texture = useArchiveTexture(previewUrl(photo.image));
  const alphaMap = useMemo(() => getArchiveFeatherMap(), []);
  const fitted = useMemo(() => fitPlanarQuad(corners), [corners]);
  const geometry = useMemo(
    () => (fitted ? createPlanarStitchedGeometry(fitted.planeCorners) : null),
    [fitted],
  );
  const borderGeometry = useMemo(
    () => (fitted ? createPlanarBorderGeometry(fitted.planeCorners) : null),
    [fitted],
  );

  useEffect(() => {
    return () => {
      geometry?.dispose();
      borderGeometry?.dispose();
    };
  }, [geometry, borderGeometry]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  const handlePointerDown = () => {
    markHotspotInteraction();
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!onSelect || event.delta > 5) {
      return;
    }

    event.stopPropagation();
    onSelect(photo);
  };

  if (!geometry || !borderGeometry) {
    return null;
  }

  return (
    <mesh
      geometry={geometry}
      renderOrder={2}
      onPointerDown={onSelect ? handlePointerDown : undefined}
      onPointerOver={
        onSelect
          ? (event) => {
              event.stopPropagation();
              setHovered(true);
              document.body.style.cursor = "pointer";
            }
          : undefined
      }
      onPointerOut={
        onSelect
          ? () => {
              setHovered(false);
              document.body.style.cursor = "";
            }
          : undefined
      }
      onClick={onSelect ? handleClick : undefined}
    >
      <meshBasicMaterial
        map={texture ?? undefined}
        alphaMap={alphaMap}
        color={texture ? "#ffffff" : "#c9b799"}
        transparent
        opacity={hovered ? 1 : texture ? opacity : 0.22}
        side={DoubleSide}
        depthWrite={false}
        toneMapped={false}
      />
      <lineLoop geometry={borderGeometry} renderOrder={3}>
        <lineBasicMaterial color="#d09a5e" transparent opacity={0.7} toneMapped={false} />
      </lineLoop>
    </mesh>
  );
}
