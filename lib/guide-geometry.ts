import { MathUtils } from 'three';

import type { GuideLook } from '@/content/guided-tour';
import { locations } from '@/lib/tour-data';

export interface CameraPose {
  yaw: number;
  pitch: number;
  fov: number;
}

/** Image coordinates on a location's panorama → world camera pose. */
export function lookToPose(location: number, look: GuideLook): CameraPose {
  // Mirrors Panorama.tsx: a sphere scaled by x = -1, then rotated about Y.
  const phi = look.u * Math.PI * 2;
  const rotation = locations[location].panoramaRotation?.[1] ?? 0;
  const x = Math.cos(phi) * Math.cos(rotation) + Math.sin(phi) * Math.sin(rotation);
  const z = -Math.cos(phi) * Math.sin(rotation) + Math.sin(phi) * Math.cos(rotation);

  return {
    yaw: Math.atan2(-x, -z),
    pitch: (0.5 - look.v) * Math.PI,
    fov: look.fov,
  };
}

/** Yaw towards the arrow that leads from one location to the next. */
export function yawTowards(from: number, to: number): number | null {
  const hotspot = locations[from].hotspots.find(item => item.target === to);
  return hotspot ? Math.atan2(-hotspot.position.x, -hotspot.position.z) : null;
}

/** Shortest walk along the tour's own arrows, excluding the start itself. */
export function findWalk(from: number, to: number): number[] | null {
  if (from === to) return [];

  const previous = new Map<number, number>([[from, from]]);
  const queue = [from];

  for (let current = queue.shift(); current !== undefined; current = queue.shift()) {
    for (const { target } of locations[current].hotspots) {
      if (target === undefined || !locations[target] || previous.has(target)) continue;
      previous.set(target, current);

      if (target === to) {
        const walk = [to];
        for (let step = current; step !== from; step = previous.get(step)!) walk.unshift(step);
        return walk;
      }
      queue.push(target);
    }
  }

  return null;
}

/** Widens the vertical FOV on portrait screens so shots keep their subject. */
export function fitFov(fov: number, aspect: number): number {
  if (aspect >= 1) return fov;
  const half = Math.tan(MathUtils.degToRad(fov) / 2) / Math.sqrt(aspect);
  return Math.min(92, MathUtils.radToDeg(Math.atan(half)) * 2);
}
