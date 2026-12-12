"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

import type { ArchivePhoto } from "@/content/archive-photos";
import Panorama from "@/components/panorama/Panorama";
import PanoramaZoom from "@/components/panorama/PanoramaZoom";
import { StitchedPhoto } from "@/components/tour/StitchedPhoto";
import type { StitchedCorner, StitchedCorners } from "@/lib/stitched-photo";

export type ViewDirection = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
};

function ViewReporter({
  viewRef,
  onView,
}: {
  viewRef: MutableRefObject<ViewDirection | null>;
  onView?: (yaw: number, pitch: number) => void;
}) {
  const { camera } = useThree();
  const direction = useMemo(() => new THREE.Vector3(), []);
  const lastUpdate = useRef(0);

  useFrame(({ clock }) => {
    const now = clock.elapsedTime;
    if (now - lastUpdate.current < 0.2) return;
    lastUpdate.current = now;

    camera.getWorldDirection(direction);
    const yaw =
      (Math.atan2(direction.x, direction.z) * 180) / Math.PI % 360;
    const normalizedYaw = (yaw + 360) % 360;
    const pitch =
      (Math.asin(Math.max(-1, Math.min(1, direction.y))) * 180) / Math.PI;

    viewRef.current = {
      x: direction.x,
      y: direction.y,
      z: direction.z,
      yaw: normalizedYaw,
      pitch,
    };
    onView?.(normalizedYaw, pitch);
  });

  return null;
}

function CameraReset({
  controlsRef,
  target,
  resetKey,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  target: [number, number, number];
  resetKey: number;
}) {
  const [targetX, targetY, targetZ] = target;

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const controls = controlsRef.current;
      if (!controls) return;

      const targetVector = new THREE.Vector3(targetX, targetY, targetZ);
      const direction = targetVector.clone().sub(new THREE.Vector3(0, 0, 0.1)).normalize();
      const offset = direction.clone().negate();

      controls.target.copy(targetVector);
      controls.setAzimuthalAngle(Math.atan2(offset.x, offset.z));
      controls.setPolarAngle(Math.acos(Math.min(1, Math.max(-1, offset.y))));
      controls.update();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [controlsRef, targetX, targetY, targetZ, resetKey]);

  return null;
}

export function NoktalamaViewer({
  texture,
  rotation,
  initialTarget,
  resetKey,
  canPick,
  photo,
  points,
  onPick,
  viewRef,
  onView,
}: {
  texture: THREE.Texture | null;
  rotation: [number, number, number];
  initialTarget: [number, number, number];
  resetKey: number;
  canPick: boolean;
  photo: ArchivePhoto;
  points: StitchedCorner[];
  onPick: (corner: StitchedCorner) => void;
  viewRef?: MutableRefObject<ViewDirection | null>;
  onView?: (yaw: number, pitch: number) => void;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [isPinching, setIsPinching] = useState(false);
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  const target = useMemo(() => new THREE.Vector3(0, 0, 0), []);

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 75, near: 0.1, far: 1000, position: [0, 0, 0.1] }}
      gl={{ alpha: false, antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x0e0d0b, 1);
      }}
    >
      <Panorama
        texture={texture}
        rotation={rotation}
        onPick={canPick && points.length < 4 ? onPick : undefined}
      />
      <PanoramaZoom
        controlsRef={controlsRef}
        onPinchChange={setIsPinching}
        onZoomChange={setIsZoomedIn}
      />

      {points.map((point, index) => {
        const direction = new THREE.Vector3(point.x, point.y, point.z).normalize();
        const position = direction.multiplyScalar(60);

        return (
          <mesh key={`${index}-${point.x}`} position={position} renderOrder={4}>
            <sphereGeometry args={[1.4, 16, 16]} />
            <meshBasicMaterial color="#e0ad72" depthTest={false} toneMapped={false} />
          </mesh>
        );
      })}

      {points.length === 4 ? (
        <StitchedPhoto
          photo={photo}
          corners={points as StitchedCorners}
          opacity={1}
        />
      ) : null}

      <OrbitControls
        ref={controlsRef}
        enabled={!isPinching}
        enableDamping
        dampingFactor={0.05}
        minDistance={1}
        maxDistance={1000}
        target={target}
        enableZoom={false}
        enablePan={false}
        rotateSpeed={isZoomedIn ? -0.38 : -0.6}
      />
      <CameraReset
        controlsRef={controlsRef}
        target={initialTarget}
        resetKey={resetKey}
      />
      {viewRef ? <ViewReporter viewRef={viewRef} onView={onView} /> : null}
    </Canvas>
  );
}
