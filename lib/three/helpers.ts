import {
  CanvasTexture,
  LinearFilter,
  MathUtils,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";

type SizedImage = CanvasImageSource & { width: number; height: number };

export function getPhotoPlaneSize(
  distance: number,
  hfovDeg: number,
  aspect: number,
): { width: number; height: number; vfov: number } {
  const hfov = MathUtils.degToRad(hfovDeg);
  const width = 2 * distance * Math.tan(hfov / 2);
  const vfov = 2 * Math.atan(Math.tan(hfov / 2) / aspect);
  const height = 2 * distance * Math.tan(vfov / 2);
  return { width, height, vfov };
}

/**
 * Curves a plane around the viewer so the photograph reads as a wide,
 * slightly concave window rather than a flat card.
 */
export function createCurvedPlane(
  width: number,
  height: number,
  curveAngleDeg: number,
  segments = 64,
): PlaneGeometry {
  const geometry = new PlaneGeometry(width, height, segments, 1);
  const position = geometry.attributes.position;
  const radius = width / MathUtils.degToRad(curveAngleDeg);

  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const angle = x / radius;
    position.setX(index, Math.sin(angle) * radius);
    position.setZ(index, (1 - Math.cos(angle)) * radius);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Builds a 2:1 atmospheric backdrop from the photograph itself: a blurred,
 * darkened colour echo plus a vignette. It is deliberately abstract and is
 * never presented as archive imagery.
 */
export function createBackdropTexture(image: SizedImage): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const context = canvas.getContext("2d");

  if (!context) {
    return new CanvasTexture(canvas);
  }

  context.fillStyle = "#0e0d0b";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const scale =
    Math.max(canvas.width / image.width, canvas.height / image.height) * 1.14;
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;

  context.save();
  try {
    context.filter = "blur(64px) saturate(0.72) brightness(0.55)";
  } catch {
    // Canvas filters are unavailable in a few older engines.
  }
  context.globalAlpha = 0.62;
  context.drawImage(
    image,
    (canvas.width - drawWidth) / 2,
    (canvas.height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
  context.restore();

  const vignette = context.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    0,
    canvas.width / 2,
    canvas.height / 2,
    canvas.width * 0.62,
  );
  vignette.addColorStop(0, "rgba(14, 13, 11, 0)");
  vignette.addColorStop(0.62, "rgba(14, 13, 11, 0.28)");
  vignette.addColorStop(1, "rgba(14, 13, 11, 0.97)");
  context.fillStyle = vignette;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}


