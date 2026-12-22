'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import type { GuideEngine } from '@/lib/guide-engine';
import { fitFov } from '@/lib/guide-geometry';

const DRAG_RADIANS_PER_PIXEL = 0.0032;

/**
 * Runs the guide's clock and aims the camera, which visitors can still drag.
 * With `headset` the camera belongs to the visitor's head.
 */
export function GuideCamera({ engine, headset }: { engine: GuideEngine; headset: boolean }) {
  const gl = useThree(state => state.gl);

  useEffect(() => {
    if (headset) return;

    const element = gl.domElement.parentElement ?? gl.domElement;
    let pointer: number | null = null;
    let x = 0;
    let y = 0;

    const onDown = (event: PointerEvent) => {
      if (pointer !== null) return;
      pointer = event.pointerId;
      x = event.clientX;
      y = event.clientY;
      engine.setDragging(true);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      engine.dragLook(
        (event.clientX - x) * DRAG_RADIANS_PER_PIXEL,
        (event.clientY - y) * DRAG_RADIANS_PER_PIXEL,
      );
      x = event.clientX;
      y = event.clientY;
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      pointer = null;
      engine.setDragging(false);
    };

    element.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      element.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      engine.setDragging(false);
    };
  }, [engine, gl, headset]);

  useFrame((state, delta) => {
    // A long frame (texture upload) must not make the camera leap.
    engine.tick(Math.min(delta, 0.1) * 1000);
    if (headset || engine.getSnapshot().status === 'idle') return;

    const camera = state.camera as THREE.PerspectiveCamera;
    const { yaw, pitch, fov } = engine.getCamera();
    camera.position.set(0, 0, 0);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.fov = fitFov(fov, camera.aspect);
    camera.updateProjectionMatrix();
  }, -1);

  return null;
}

interface GuidePanoramaProps {
  engine: GuideEngine;
  texture: THREE.Texture | null;
  rotation: [number, number, number];
  location: number | null;
}

/** Panorama sphere that crossfades and slides between locations. */
export function GuidePanorama({ engine, texture, rotation, location }: GuidePanoramaProps) {
  const currentRef = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>(null);
  const previousRef = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>(null);
  const shownRef = useRef<number | null>(null);
  const geometry = useMemo(() => new THREE.SphereGeometry(500, 60, 40), []);
  const rotationY = rotation[1];

  useEffect(() => () => geometry.dispose(), [geometry]);

  // Runs before the next frame is drawn, so the swap never flashes.
  useLayoutEffect(() => {
    const current = currentRef.current;
    const previous = previousRef.current;
    if (!current || !previous || !texture || location === null) return;

    const isNew = shownRef.current !== null && shownRef.current !== location;
    if (isNew) {
      previous.material.map = current.material.map;
      previous.material.needsUpdate = true;
      previous.rotation.copy(current.rotation);
    }

    const hadMap = current.material.map !== null;
    current.material.map = texture;
    if (!hadMap) current.material.needsUpdate = true;
    current.rotation.set(0, rotationY, 0);
    current.visible = true;

    if (shownRef.current !== location) {
      shownRef.current = location;
      engine.notifyDisplayed(location, isNew);
    }
  }, [engine, location, rotationY, texture]);

  useFrame(() => {
    const current = currentRef.current;
    const previous = previousRef.current;
    if (!current || !previous) return;

    const { fade } = engine.getWalk(current.position, previous.position);
    previous.visible = fade > 0.001 && previous.material.map !== null;
    previous.material.opacity = fade;
  });

  return (
    <>
      <mesh ref={currentRef} geometry={geometry} scale={[-1, 1, 1]} visible={false}>
        <meshBasicMaterial side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={previousRef} geometry={geometry} scale={[-1, 1, 1]} visible={false} renderOrder={1}>
        <meshBasicMaterial side={THREE.DoubleSide} transparent depthTest={false} depthWrite={false} />
      </mesh>
    </>
  );
}

/** Hands the camera back to OrbitControls without a jump. */
export function releaseGuideCamera(camera: THREE.Camera, target: [number, number, number]) {
  const forward = camera.getWorldDirection(new THREE.Vector3());
  camera.position.set(...target).sub(forward);
  const perspective = camera as THREE.PerspectiveCamera;
  if (perspective.isPerspectiveCamera) {
    perspective.fov = 75;
    perspective.updateProjectionMatrix();
  }
}
