'use client';

import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

interface PanoramaProps {
  texture: THREE.Texture | null;
  rotation: [number, number, number];
  onPick?: (point: THREE.Vector3) => void;
}

/**
 * Texture-driven panorama sphere. Progressive loading and texture lifetime
 * live in useProgressivePanorama; this component only presents the map.
 * `onPick` is used only by the development placement helper.
 */
export default function Panorama({ texture, rotation, onPick }: PanoramaProps) {
  if (!texture) {
    return null;
  }

  const handleClick = onPick
    ? (event: ThreeEvent<MouseEvent>) => {
        if (event.delta > 5) {
          return;
        }

        event.stopPropagation();
        onPick(event.point.clone());
      }
    : undefined;

  return (
    <mesh scale={[-1, 1, 1]} rotation={rotation} onClick={handleClick}>
      <sphereGeometry args={[500, 60, 40]} />
      <meshBasicMaterial map={texture} side={THREE.DoubleSide} />
    </mesh>
  );
}
