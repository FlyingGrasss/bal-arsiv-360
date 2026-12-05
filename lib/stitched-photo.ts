import { BufferGeometry, Float32BufferAttribute } from "three";

export type StitchedCorner = { x: number; y: number; z: number };

export type StitchedCorners = [
  StitchedCorner,
  StitchedCorner,
  StitchedCorner,
  StitchedCorner,
];

/**
 * Close to the panorama sphere (radius 500) so the patch reads as part of the
 * scene instead of a card floating in front of it.
 */
export const STITCHED_RADIUS = 480;

function normalizeCorner(corner: StitchedCorner): StitchedCorner {
  const length = Math.hypot(corner.x, corner.y, corner.z) || 1;
  return { x: corner.x / length, y: corner.y / length, z: corner.z / length };
}

function cornerPosition(corner: StitchedCorner, radius: number): [number, number, number] {
  const direction = normalizeCorner(corner);
  return [direction.x * radius, direction.y * radius, direction.z * radius];
}

/**
 * A four-vertex patch. With the camera at the sphere centre, the four corner
 * directions define the projection exactly; UVs are pinned to TL, TR, BR, BL
 * so the photo is not mirrored or upside down.
 */
export function createStitchedGeometry(corners: StitchedCorners): BufferGeometry {
  const positions = corners.flatMap((corner) => cornerPosition(corner, STITCHED_RADIUS));
  const geometry = new BufferGeometry();

  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute(
    "uv",
    new Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Thin bronze border around the patch, slightly in front of the photo.
 */
export function createStitchedBorderGeometry(corners: StitchedCorners): BufferGeometry {
  const positions = corners.flatMap((corner) =>
    cornerPosition(corner, STITCHED_RADIUS - 0.35),
  );
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

export function angleBetween(first: StitchedCorner, second: StitchedCorner): number {
  const a = normalizeCorner(first);
  const b = normalizeCorner(second);
  const dot = Math.min(1, Math.max(-1, a.x * b.x + a.y * b.y + a.z * b.z));
  return Math.acos(dot);
}

export type StitchedMetrics = {
  widthDeg: number;
  heightDeg: number;
  aspect: number;
  convex: boolean;
};

export function measureStitchedQuad(corners: StitchedCorners): StitchedMetrics {
  const [topLeft, topRight, bottomRight, bottomLeft] = corners.map(normalizeCorner);

  const width = (angleBetween(topLeft, topRight) + angleBetween(bottomLeft, bottomRight)) / 2;
  const height = (angleBetween(topLeft, bottomLeft) + angleBetween(topRight, bottomRight)) / 2;
  const center = normalizeCorner({
    x: topLeft.x + topRight.x + bottomRight.x + bottomLeft.x,
    y: topLeft.y + topRight.y + bottomRight.y + bottomLeft.y,
    z: topLeft.z + topRight.z + bottomRight.z + bottomLeft.z,
  });

  const worldUp = Math.abs(center.y) > 0.94 ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 };
  let right = {
    x: worldUp.y * center.z - worldUp.z * center.y,
    y: worldUp.z * center.x - worldUp.x * center.z,
    z: worldUp.x * center.y - worldUp.y * center.x,
  };
  const rightLength = Math.hypot(right.x, right.y, right.z) || 1;
  right = { x: right.x / rightLength, y: right.y / rightLength, z: right.z / rightLength };
  const up = {
    x: center.y * right.z - center.z * right.y,
    y: center.z * right.x - center.x * right.z,
    z: center.x * right.y - center.y * right.x,
  };

  const project = (corner: StitchedCorner) => {
    const depth = corner.x * center.x + corner.y * center.y + corner.z * center.z || 1;
    return {
      x: (corner.x * right.x + corner.y * right.y + corner.z * right.z) / depth,
      y: (corner.x * up.x + corner.y * up.y + corner.z * up.z) / depth,
    };
  };

  const projected = [topLeft, topRight, bottomRight, bottomLeft].map(project);
  let sign = 0;
  let convex = true;

  for (let index = 0; index < projected.length; index += 1) {
    const current = projected[index];
    const next = projected[(index + 1) % projected.length];
    const after = projected[(index + 2) % projected.length];
    const cross =
      (next.x - current.x) * (after.y - next.y) -
      (next.y - current.y) * (after.x - next.x);

    if (Math.abs(cross) < 1e-9) {
      convex = false;
      break;
    }

    if (sign === 0) {
      sign = Math.sign(cross);
    } else if (Math.sign(cross) !== sign) {
      convex = false;
      break;
    }
  }

  return {
    widthDeg: (width * 180) / Math.PI,
    heightDeg: (height * 180) / Math.PI,
    aspect: height > 0 ? width / height : 0,
    convex,
  };
}

export function sanitizeStitchedCorners(value: unknown): StitchedCorners | null {
  if (!Array.isArray(value) || value.length !== 4) {
    return null;
  }

  const corners: StitchedCorner[] = [];
  for (const entry of value) {
    if (
      typeof entry !== "object" ||
      entry === null ||
      !Number.isFinite((entry as StitchedCorner).x) ||
      !Number.isFinite((entry as StitchedCorner).y) ||
      !Number.isFinite((entry as StitchedCorner).z)
    ) {
      return null;
    }

    const corner = entry as StitchedCorner;
    if (Math.hypot(corner.x, corner.y, corner.z) < 1e-6) {
      return null;
    }

    corners.push(corner);
  }

  return corners as StitchedCorners;
}
