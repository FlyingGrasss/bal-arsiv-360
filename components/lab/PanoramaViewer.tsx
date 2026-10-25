"use client";
/* eslint-disable @next/next/no-img-element -- Archive derivatives use native srcSet intentionally. */

import { Loader2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BackSide,
  Clock,
  FrontSide,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  PerspectiveCamera,
  RepeatWrapping,
  Scene as ThreeScene,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  WebGLRenderer,
  type Material,
} from "three";
import { useDeviceOrientation } from "@/hooks/useDeviceOrientation";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { Dictionary } from "@/lib/i18n";
import {
  clampFov,
  clampPitch,
  deviceOrientationToQuaternion,
  shortestAngleDelta,
  yawPitchFromQuaternion,
} from "@/lib/orientation";
import type { Locale, Scene } from "@/lib/scenes";
import {
  createBackdropTexture,
  createCurvedPlane,
  getPhotoPlaneSize,
} from "@/lib/three/helpers";
import { ViewerControls } from "./ViewerControls";

type ImmersiveMode = "portal" | "ai360";
type LoadError = "image" | "ai360" | null;

type PanoramaViewerProps = {
  scene: Scene;
  mode: ImmersiveMode;
  locale: Locale;
  dict: Dictionary;
  onFallback: () => void;
};

const PHOTO_DISTANCE = 12;
const DEFAULT_FOV = 68;

function distanceBetween(points: Map<number, { x: number; y: number }>): number {
  const [first, second] = [...points.values()];
  if (!first || !second) return 0;
  return Math.hypot(second.x - first.x, second.y - first.y);
}

function computePhotoHfov(viewportAspect: number, photoAspect: number): number {
  const toRad = Math.PI / 180;
  const cameraHfov =
    2 * Math.atan(Math.tan((DEFAULT_FOV * toRad) / 2) * viewportAspect);
  const horizontalFit = cameraHfov * 0.92;
  const verticalFit =
    2 * Math.atan(Math.tan(DEFAULT_FOV * 0.46 * toRad) * photoAspect);
  const hfov = Math.min(horizontalFit, verticalFit);
  return Math.max(30, Math.min(68, hfov / toRad));
}

export function PanoramaViewer({
  scene,
  mode,
  locale,
  dict,
  onFallback,
}: PanoramaViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  const targetYaw = useRef(0);
  const targetPitch = useRef(0);
  const currentYaw = useRef(0);
  const currentPitch = useRef(0);
  const targetFov = useRef(DEFAULT_FOV);
  const currentFov = useRef(DEFAULT_FOV);

  const motionOnRef = useRef(false);
  const gyroInitialized = useRef(false);
  const gyroOffset = useRef({ yaw: 0, pitch: 0 });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LoadError>(null);
  const [webglError, setWebglError] = useState(false);
  const [motionOn, setMotionOn] = useState(false);
  const [motionPending, setMotionPending] = useState(false);
  const [motionNotice, setMotionNotice] = useState<string | null>(null);

  const reducedMotion = usePrefersReducedMotion();
  const reducedMotionRef = useRef(reducedMotion);
  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const {
    supported: motionSupported,
    getSample,
    hasSample,
    request: requestMotion,
  } = useDeviceOrientation(motionOn);

  useEffect(() => {
    motionOnRef.current = motionOn;
    if (motionOn) gyroInitialized.current = false;
  }, [motionOn]);

  useEffect(() => {
    if (!motionOn || hasSample) return;

    const timeout = window.setTimeout(() => {
      if (!getSample()) setMotionNotice(dict.controls.motionUnsupported);
    }, 2500);

    return () => window.clearTimeout(timeout);
  }, [motionOn, hasSample, getSample, dict.controls.motionUnsupported]);

  const resetView = useCallback(() => {
    targetYaw.current = 0;
    targetPitch.current = 0;
    targetFov.current = DEFAULT_FOV;
    gyroOffset.current = { yaw: 0, pitch: 0 };
    gyroInitialized.current = false;
    setMotionOn(false);
    setMotionNotice(null);
  }, []);

  const handleMotionToggle = async () => {
    if (motionOn) {
      setMotionOn(false);
      setMotionNotice(null);
      return;
    }
    if (motionPending) return;

    setMotionPending(true);
    setMotionNotice(null);
    const granted = await requestMotion();
    setMotionPending(false);

    if (granted) {
      gyroInitialized.current = false;
      setMotionOn(true);
    } else {
      setMotionNotice(
        motionSupported
          ? dict.controls.motionDenied
          : dict.controls.motionUnsupported,
      );
    }
  };

  const notice = motionNotice;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let disposed = false;
    let frame = 0;

    setLoading(true);
    setError(null);
    setWebglError(false);

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => {
        setWebglError(true);
        setLoading(false);
      });
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = NoToneMapping;
    renderer.setClearColor(0x0e0d0b, 1);
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.appendChild(renderer.domElement);

    const threeScene = new ThreeScene();
    const camera = new PerspectiveCamera(
      DEFAULT_FOV,
      Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
      0.1,
      200,
    );
    camera.rotation.order = "YXZ";

    const backgroundMaterial = new MeshBasicMaterial({
      color: 0x17140f,
      side: BackSide,
      depthWrite: false,
      toneMapped: false,
    });
    const backgroundMesh = new Mesh(
      new SphereGeometry(50, 64, 40),
      backgroundMaterial,
    );
    backgroundMesh.renderOrder = -1;
    threeScene.add(backgroundMesh);

    const textureLoader = new TextureLoader();
    let envTexture: Texture | null = null;
    let backgroundTexture: Texture | null = null;
    let photoTexture: Texture | null = null;

    const isAi360 = mode === "ai360" && Boolean(scene.ai360);

    if (isAi360) {
      envTexture = textureLoader.load(
        scene.ai360 as string,
        () => {
          if (!cancelled) setLoading(false);
        },
        undefined,
        () => {
          if (!cancelled) {
            setError("ai360");
            setLoading(false);
          }
        },
      );
      envTexture.colorSpace = SRGBColorSpace;
      envTexture.minFilter = LinearFilter;
      envTexture.magFilter = LinearFilter;
      envTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      // SphereGeometry's inside UVs mirror the image horizontally; flip u so
      // the archive photo is not left-right reversed.
      envTexture.wrapS = RepeatWrapping;
      envTexture.repeat.x = -1;
      envTexture.offset.x = 1;
      envTexture.needsUpdate = true;
      backgroundMaterial.map = envTexture;
      backgroundMaterial.color.set(0xffffff);
      backgroundMaterial.needsUpdate = true;
      // SphereGeometry places u=0.5 at +X; rotate it to the initial -Z view.
      backgroundMesh.rotation.y = -Math.PI / 2;
    } else {
      photoTexture = textureLoader.load(
        scene.image,
        (loaded) => {
          if (cancelled) return;
          const image = loaded.image as CanvasImageSource & {
            width: number;
            height: number;
          };
          if (image?.width && image?.height) {
            backgroundTexture = createBackdropTexture(image);
            backgroundMaterial.map = backgroundTexture;
            backgroundMaterial.color.set(0xffffff);
            backgroundMaterial.needsUpdate = true;
          }
          setLoading(false);
        },
        undefined,
        () => {
          if (cancelled) return;
          setError("image");
          setLoading(false);
        },
      );

      photoTexture.colorSpace = SRGBColorSpace;
      photoTexture.minFilter = LinearFilter;
      photoTexture.magFilter = LinearFilter;
      photoTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

      const viewportAspect = Math.max(
        0.3,
        Math.min(
          3,
          Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
        ),
      );
      const photoHfov = computePhotoHfov(viewportAspect, scene.aspect);
      const { width, height } = getPhotoPlaneSize(
        PHOTO_DISTANCE,
        photoHfov,
        scene.aspect,
      );

      const photoMaterial = new MeshBasicMaterial({
        map: photoTexture,
        toneMapped: false,
        side: FrontSide,
      });
      const photoMesh = new Mesh(
        createCurvedPlane(width, height, photoHfov, 72),
        photoMaterial,
      );
      photoMesh.position.z = -PHOTO_DISTANCE;
      photoMesh.renderOrder = 2;
      threeScene.add(photoMesh);

      const backing = new Mesh(
        createCurvedPlane(width + 0.42, height + 0.42, photoHfov, 72),
        new MeshBasicMaterial({ color: 0x2a241c, toneMapped: false }),
      );
      backing.position.z = -PHOTO_DISTANCE - 0.09;
      backing.renderOrder = 1;
      threeScene.add(backing);
    }

    const clock = new Clock();
    const tick = () => {
      if (disposed) return;

      if (document.hidden) {
        frame = requestAnimationFrame(tick);
        return;
      }

      const delta = Math.min(clock.getDelta(), 0.05);
      const sample = getSample();

      if (motionOnRef.current && sample) {
        const quaternion = deviceOrientationToQuaternion(sample);
        const { yaw, pitch } = yawPitchFromQuaternion(quaternion);

        if (!gyroInitialized.current) {
          gyroOffset.current = {
            yaw: currentYaw.current - yaw,
            pitch: currentPitch.current - pitch,
          };
          gyroInitialized.current = true;
        }

        targetYaw.current = yaw + gyroOffset.current.yaw;
        targetPitch.current = clampPitch(pitch + gyroOffset.current.pitch);
      }

      const damping = reducedMotionRef.current
        ? 1
        : 1 - Math.exp(-delta * 14);

      currentYaw.current +=
        shortestAngleDelta(currentYaw.current, targetYaw.current) * damping;
      currentPitch.current +=
        (targetPitch.current - currentPitch.current) * damping;
      currentFov.current += (targetFov.current - currentFov.current) * damping;

      if (Math.abs(camera.fov - currentFov.current) > 0.001) {
        camera.fov = currentFov.current;
        camera.updateProjectionMatrix();
      }

      camera.rotation.set(currentPitch.current, currentYaw.current, 0);
      renderer.render(threeScene, camera);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    const resize = () => {
      const widthNow = host.clientWidth;
      const heightNow = host.clientHeight;
      if (!widthNow || !heightNow) return;
      renderer.setSize(widthNow, heightNow, false);
      camera.aspect = widthNow / heightNow;
      camera.updateProjectionMatrix();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const pointers = new Map<number, { x: number; y: number }>();
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let pinchStartDistance = 0;
    let pinchStartFov = DEFAULT_FOV;

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      host.setPointerCapture(event.pointerId);
      host.focus({ preventScroll: true });
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointers.size === 1) {
        dragging = true;
        lastX = event.clientX;
        lastY = event.clientY;
      } else if (pointers.size === 2) {
        dragging = false;
        pinchStartDistance = distanceBetween(pointers);
        pinchStartFov = targetFov.current;
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointers.size >= 2) {
        const distance = distanceBetween(pointers);
        if (pinchStartDistance > 0) {
          targetFov.current = clampFov(
            pinchStartFov * (pinchStartDistance / Math.max(distance, 1)),
          );
        }
        return;
      }

      if (!dragging) return;

      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;

      if (motionOnRef.current) {
        gyroOffset.current.yaw += dx * 0.0026;
        gyroOffset.current.pitch = clampPitch(
          gyroOffset.current.pitch + dy * 0.0022,
        );
      } else {
        targetYaw.current += dx * 0.0026;
        targetPitch.current = clampPitch(targetPitch.current + dy * 0.0022);
      }
    };

    const onPointerEnd = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      if (host.hasPointerCapture(event.pointerId)) {
        host.releasePointerCapture(event.pointerId);
      }

      if (pointers.size === 1) {
        const remaining = [...pointers.values()][0];
        dragging = true;
        lastX = remaining.x;
        lastY = remaining.y;
        pinchStartDistance = 0;
      } else if (pointers.size === 0) {
        dragging = false;
        pinchStartDistance = 0;
      }
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      targetFov.current = clampFov(targetFov.current + event.deltaY * 0.02);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const step = 0.12;
      const pitchStep = 0.08;

      switch (event.key) {
        case "ArrowLeft":
          if (motionOnRef.current) gyroOffset.current.yaw += step;
          else targetYaw.current += step;
          break;
        case "ArrowRight":
          if (motionOnRef.current) gyroOffset.current.yaw -= step;
          else targetYaw.current -= step;
          break;
        case "ArrowUp":
          if (motionOnRef.current) {
            gyroOffset.current.pitch = clampPitch(
              gyroOffset.current.pitch + pitchStep,
            );
          } else {
            targetPitch.current = clampPitch(
              targetPitch.current + pitchStep,
            );
          }
          break;
        case "ArrowDown":
          if (motionOnRef.current) {
            gyroOffset.current.pitch = clampPitch(
              gyroOffset.current.pitch - pitchStep,
            );
          } else {
            targetPitch.current = clampPitch(
              targetPitch.current - pitchStep,
            );
          }
          break;
        case "+":
        case "=":
          targetFov.current = clampFov(targetFov.current - 4);
          break;
        case "-":
        case "_":
          targetFov.current = clampFov(targetFov.current + 4);
          break;
        case "0":
          resetView();
          break;
        default:
          return;
      }

      event.preventDefault();
    };

    host.addEventListener("pointerdown", onPointerDown);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerup", onPointerEnd);
    host.addEventListener("pointercancel", onPointerEnd);
    host.addEventListener("wheel", onWheel, { passive: false });
    host.addEventListener("keydown", onKeyDown);

    return () => {
      cancelled = true;
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();

      host.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerup", onPointerEnd);
      host.removeEventListener("pointercancel", onPointerEnd);
      host.removeEventListener("wheel", onWheel);
      host.removeEventListener("keydown", onKeyDown);

      const textures = new Set<Texture>();

      threeScene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        for (const material of materials) {
          const mapped = material as Material & {
            map?: Texture | null;
          };
          if (mapped.map) textures.add(mapped.map);
          material.dispose();
        }
      });

      textures.forEach((texture) => texture.dispose());
      envTexture?.dispose();
      backgroundTexture?.dispose();
      photoTexture?.dispose();

      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [
    getSample,
    mode,
    resetView,
    scene.ai360,
    scene.aspect,
    scene.id,
    scene.image,
  ]);

  const immersiveLabel = dict.view.modes[mode].label;

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink">
      <p id="panorama-instructions" className="sr-only">
        {dict.controls.dragHint} {dict.controls.keyboardHint}
      </p>

      <div
        ref={hostRef}
        role="region"
        tabIndex={0}
        aria-label={`${scene.title[locale]} — ${immersiveLabel}`}
        aria-describedby="panorama-instructions"
        className="viewer-surface absolute inset-0 z-0"
      />

      {webglError || error ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-ink p-6 text-center">
          {error === "ai360" ? (
            <img
              src={scene.image}
              alt={`${scene.title[locale]} — ${scene.dateLabel[locale]}`}
              className="max-h-[62%] max-w-full rounded-lg border border-line object-contain opacity-80"
            />
          ) : null}
          <p className="max-w-md text-sm leading-relaxed text-paper-dim">
            {webglError
              ? dict.errors.webgl
              : error === "ai360"
                ? dict.errors.ai360Error
                : dict.errors.image}
          </p>
          <button
            type="button"
            onClick={onFallback}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-line bg-ink-soft px-4 text-sm font-medium text-paper transition-colors hover:border-line-strong"
          >
            {dict.view.modes.exhibit.label}
          </button>
        </div>
      ) : null}

      {loading && !webglError && !error ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <div className="flex items-center gap-2 rounded-lg border border-line bg-ink px-3 py-2 text-xs text-paper-dim">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {dict.loading}
          </div>
        </div>
      ) : null}

      {notice && !webglError && !error ? (
        <div
          role="status"
          className="pointer-events-auto absolute left-1/2 top-16 z-30 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 sm:top-3"
        >
          <div className="flex items-start gap-2 rounded-lg border border-line bg-ink p-3 text-xs leading-relaxed text-paper-dim shadow-xl">
            <p className="flex-1">{notice}</p>
            <button
              type="button"
              onClick={() => setMotionNotice(null)}
              aria-label={dict.close}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:text-paper"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {!notice && !loading && !webglError && !error ? (
        <div className="pointer-events-none absolute left-1/2 top-3 z-20 hidden -translate-x-1/2 sm:block">
          <span className="rounded-full border border-line bg-ink px-3 py-1 text-[10px] text-muted">
            {dict.controls.dragHint}
          </span>
        </div>
      ) : null}

      {!webglError && !error ? (
        <ViewerControls
          dict={dict}
          onZoomIn={() => {
            targetFov.current = clampFov(targetFov.current - 5);
          }}
          onZoomOut={() => {
            targetFov.current = clampFov(targetFov.current + 5);
          }}
          onReset={resetView}
          motion={{
            supported: motionSupported,
            active: motionOn,
            pending: motionPending,
            onToggle: handleMotionToggle,
          }}
        />
      ) : null}
    </div>
  );
}
