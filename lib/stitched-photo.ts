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

/**
 * A four-vertex planar patch. The corners come from fitPlanarQuad and share a
 * real plane, so the two triangles cannot fold. UVs are pinned to TL, TR, BR,
 * BL so the photo is not mirrored or upside down.
 */
export function createPlanarStitchedGeometry(corners: StitchedCorners): BufferGeometry {
  const positions = corners.flatMap((corner) => [
    corner.x * STITCHED_RADIUS,
    corner.y * STITCHED_RADIUS,
    corner.z * STITCHED_RADIUS,
  ]);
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
 * Thin bronze border around the planar patch, slightly in front of the photo.
 */
export function createPlanarBorderGeometry(corners: StitchedCorners): BufferGeometry {
  const factor = (STITCHED_RADIUS - 0.35) / STITCHED_RADIUS;
  const positions = corners.flatMap((corner) => [
    corner.x * STITCHED_RADIUS * factor,
    corner.y * STITCHED_RADIUS * factor,
    corner.z * STITCHED_RADIUS * factor,
  ]);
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

function dot(first: StitchedCorner, second: StitchedCorner): number {
  return first.x * second.x + first.y * second.y + first.z * second.z;
}

function cross(first: StitchedCorner, second: StitchedCorner): StitchedCorner {
  return {
    x: first.y * second.z - first.z * second.y,
    y: first.z * second.x - first.x * second.z,
    z: first.x * second.y - first.y * second.x,
  };
}

function subtract(first: StitchedCorner, second: StitchedCorner): StitchedCorner {
  return { x: first.x - second.x, y: first.y - second.y, z: first.z - second.z };
}

function scale(vector: StitchedCorner, factor: number): StitchedCorner {
  return { x: vector.x * factor, y: vector.y * factor, z: vector.z * factor };
}

type PlanarProjection = {
  point: StitchedCorner;
  screen: { x: number; y: number };
};

function projectToPlaneBasis(
  points: StitchedCorner[],
  center: StitchedCorner,
): PlanarProjection[] {
  const worldUp =
    Math.abs(center.y) > 0.94
      ? { x: 0, y: 0, z: 1 }
      : { x: 0, y: 1, z: 0 };
  let right = cross(worldUp, center);
  const rightLength = Math.hypot(right.x, right.y, right.z) || 1;
  right = scale(right, 1 / rightLength);
  const up = cross(center, right);

  return points.map((point) => {
    const depth = dot(point, center) || 1;
    return {
      point,
      screen: {
        x: dot(point, right) / depth,
        y: dot(point, up) / depth,
      },
    };
  });
}

function isConvex(projected: PlanarProjection[]): boolean {
  if (projected.length !== 4) {
    return false;
  }

  let sign = 0;
  for (let index = 0; index < projected.length; index += 1) {
    const current = projected[index].screen;
    const next = projected[(index + 1) % projected.length].screen;
    const after = projected[(index + 2) % projected.length].screen;
    const value =
      (next.x - current.x) * (after.y - next.y) -
      (next.y - current.y) * (after.x - next.x);

    if (Math.abs(value) < 1e-9) {
      return false;
    }

    if (sign === 0) {
      sign = Math.sign(value);
    } else if (Math.sign(value) !== sign) {
      return false;
    }
  }

  return true;
}

function distance(first: StitchedCorner, second: StitchedCorner): number {
  return Math.hypot(
    first.x - second.x,
    first.y - second.y,
    first.z - second.z,
  );
}

function orderLikeInput(cycle: PlanarProjection[], reference: StitchedCorner[]): StitchedCorner[] {
  let best = cycle.map((entry) => entry.point);
  let bestCost = Number.POSITIVE_INFINITY;

  const candidates = [cycle, [...cycle].reverse()];
  for (const candidate of candidates) {
    for (let offset = 0; offset < candidate.length; offset += 1) {
      const ordered = candidate.map(
        (_, index) => candidate[(index + offset) % candidate.length].point,
      );
      const cost = ordered.reduce(
        (total, point, index) => total + distance(point, reference[index]),
        0,
      );

      if (cost < bestCost) {
        bestCost = cost;
        best = ordered;
      }
    }
  }

  return best;
}

export type FittedQuad = {
  /** Unit directions, used for ordering and metrics. */
  corners: StitchedCorners;
  /** Actual points on the fitted plane, used to build a fold-free mesh. */
  planeCorners: StitchedCorners;
  planeDeviationDeg: number;
  reordered: boolean;
};

function projectOntoPlane(
  corner: StitchedCorner,
  normal: StitchedCorner,
  planeOffset: number,
): StitchedCorner {
  return subtract(corner, scale(normal, dot(corner, normal) - planeOffset));
}

/**
 * Projects the four clicked directions onto their best-fit plane. A planar
 * quad cannot fold along its diagonal, which is what made non-planar clicks
 * look like a torn photo. The corner order is also repaired if the clicks form
 * a bow-tie.
 */
export function fitPlanarQuad(raw: StitchedCorners): FittedQuad | null {
  const points = raw.map(normalizeCorner);
  const center = normalizeCorner({
    x: points[0].x + points[1].x + points[2].x + points[3].x,
    y: points[0].y + points[1].y + points[2].y + points[3].y,
    z: points[0].z + points[1].z + points[2].z + points[3].z,
  });

  let normal = cross(subtract(points[1], points[0]), subtract(points[2], points[0]));
  if (Math.hypot(normal.x, normal.y, normal.z) < 1e-6) {
    normal = cross(subtract(points[2], points[0]), subtract(points[3], points[0]));
  }
  if (Math.hypot(normal.x, normal.y, normal.z) < 1e-6) {
    return null;
  }

  normal = normalizeCorner(normal);
  if (dot(normal, center) < 0) {
    normal = scale(normal, -1);
  }

  const planeOffset = dot(center, normal);
  const projected = points.map((point) =>
    normalizeCorner(
      subtract(point, scale(normal, dot(point, normal) - planeOffset)),
    ),
  );

  const projectedBasis = projectToPlaneBasis(projected, center);
  if (!isConvex(projectedBasis)) {
    const sorted = projectToPlaneBasis(projected, center).sort(
      (first, second) =>
        Math.atan2(first.screen.y, first.screen.x) -
        Math.atan2(second.screen.y, second.screen.x),
    );
    const ordered = orderLikeInput(sorted, points);
    const orderedBasis = projectToPlaneBasis(ordered, center);
    if (!isConvex(orderedBasis)) {
      return null;
    }

    return {
      corners: ordered as StitchedCorners,
      planeCorners: ordered.map((corner) =>
        projectOntoPlane(corner, normal, planeOffset),
      ) as StitchedCorners,
      planeDeviationDeg: Math.max(
        ...points.map(
          (point, index) =>
            (angleBetween(point, ordered[index]) * 180) / Math.PI,
        ),
      ),
      reordered: true,
    };
  }

  return {
    corners: projected as StitchedCorners,
    planeCorners: projected.map((corner) =>
      projectOntoPlane(corner, normal, planeOffset),
    ) as StitchedCorners,
    planeDeviationDeg: Math.max(
      ...points.map(
        (point, index) =>
          (angleBetween(point, projected[index]) * 180) / Math.PI,
      ),
    ),
    reordered: false,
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
