"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import { Quaternion, Vector3 } from "three";
import type { ArchivePhoto } from "@/content/archive-photos";
import { useArchiveTexture } from "@/lib/archive-photo-texture";
import { markHotspotInteraction } from "@/lib/panorama-interaction";

const POSITION_SCALE = 50;
const DEFAULT_WIDTH = 0.6;
const MAT_BORDER = 0.4;
const SURFACE_OFFSET = 0.15;

type ArchivePhotoPlaneProps = {
  photo: ArchivePhoto;
  onSelect: (photo: ArchivePhoto) => void;
};

function ArchivePhotoPlane({ photo, onSelect }: ArchivePhotoPlaneProps) {
  const [hovered, setHovered] = useState(false);
  const previewUrl = photo.image.replace(/display\.webp$/, "preview.webp");
  const texture = useArchiveTexture(previewUrl);

  const placement = useMemo(() => {
    const position = new Vector3(
      photo.position.x,
      photo.position.y,
      photo.position.z,
    );
    const quaternion = new Quaternion().setFromUnitVectors(
      new Vector3(0, 0, 1),
      position.clone().normalize().negate(),
    );

    return {
      worldPosition: [
        photo.position.x * POSITION_SCALE,
        photo.position.y * POSITION_SCALE,
        photo.position.z * POSITION_SCALE,
      ] as [number, number, number],
      quaternion,
    };
  }, [photo.position.x, photo.position.y, photo.position.z]);

  const width = (photo.width ?? DEFAULT_WIDTH) * POSITION_SCALE;
  const aspect = photo.aspect > 0 ? photo.aspect : 1;
  const height = width / aspect;

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  const handlePointerDown = () => {
    markHotspotInteraction();
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 5) return;
    event.stopPropagation();
    onSelect(photo);
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  };

  const handlePointerOut = () => {
    setHovered(false);
    document.body.style.cursor = "";
  };

  return (
    <group
      position={placement.worldPosition}
      quaternion={placement.quaternion}
      scale={hovered ? 1.04 : 1}
      onPointerDown={handlePointerDown}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      <mesh renderOrder={1}>
        <planeGeometry
          args={[width + MAT_BORDER * 2, height + MAT_BORDER * 2]}
        />
        <meshBasicMaterial color="#e7ddcc" toneMapped={false} />
      </mesh>

      {texture ? (
        <mesh position={[0, 0, SURFACE_OFFSET]} renderOrder={2}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
}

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
        .filter((photo) => !photo.hidden)
        .map((photo) => (
          <ArchivePhotoPlane key={photo.id} photo={photo} onSelect={onSelect} />
        ))}
    </group>
  );
}
