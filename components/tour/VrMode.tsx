'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { StereoEffect } from 'three-stdlib';

import {
  deviceOrientationToQuaternion,
  yawPitchFromQuaternion,
  type OrientationSample,
} from '@/lib/orientation';
import type { VrKind } from '@/lib/vr';

/**
 * Objects with `userData.vrSelect` are what the VR pointer can activate.
 * Hotspot sprites set it; nothing else in the scene needs to know about VR.
 */
export type VrSelectable = THREE.Object3D & {
  /** `vrDeliberate`: gaze must first look away after the previous selection. */
  userData: { vrSelect?: () => void; vrDeliberate?: boolean };
};

const DWELL_MS = 1400;
const RELEASE_MS = 100;
const RETICLE_IDLE_DISTANCE = 40;
const RETICLE_ANGULAR_SIZE = 0.028;
const CARDBOARD_FOV = 80;
const DEFAULT_FOV = 75;
const Y_AXIS = new THREE.Vector3(0, 1, 0);

function collectSelectables(scene: THREE.Scene, into: THREE.Object3D[]) {
  into.length = 0;
  scene.traverseVisible(object => {
    if (typeof object.userData?.vrSelect === 'function') {
      into.push(object);
    }
  });
  return into;
}

/** R3F's DOM pointer events assume a mono camera; switch them off in VR. */
export function VrEventsGuard({ active }: { active: boolean }) {
  const setEvents = useThree(state => state.setEvents);

  useEffect(() => {
    if (!active) {
      return;
    }

    setEvents({ enabled: false });
    return () => setEvents({ enabled: true });
  }, [active, setEvents]);

  return null;
}

/**
 * Cardboard: drives the camera from the gyroscope and renders side-by-side
 * stereo. Without orientation samples (desktop testing) the camera keeps
 * whatever OrbitControls does, so the stereo view can still be dragged.
 */
export function CardboardRig({
  getSample,
}: {
  getSample: () => OrientationSample | null;
}) {
  const { gl, scene, camera } = useThree();
  const effect = useMemo(() => {
    const stereo = new StereoEffect(gl);
    stereo.setEyeSeparation(0.064);
    return stereo;
  }, [gl]);
  const yawOffsetRef = useRef<number | null>(null);
  const yawQuaternion = useMemo(() => new THREE.Quaternion(), []);

  useEffect(() => {
    setCameraFov(camera, CARDBOARD_FOV);

    return () => {
      setCameraFov(camera, DEFAULT_FOV);
      resetFullViewport(gl);
    };
  }, [camera, gl]);

  useFrame(() => {
    const sample = getSample();

    if (sample) {
      const device = deviceOrientationToQuaternion(sample);

      if (yawOffsetRef.current === null) {
        // Keep looking where the user was looking when VR started.
        const deviceYaw = yawPitchFromQuaternion(device).yaw;
        const viewYaw = yawPitchFromQuaternion(camera.quaternion).yaw;
        yawOffsetRef.current = viewYaw - deviceYaw;
      }

      yawQuaternion.setFromAxisAngle(Y_AXIS, yawOffsetRef.current);
      camera.quaternion.copy(yawQuaternion).multiply(device);
      camera.updateMatrixWorld();
    }

    effect.render(scene, camera);
  }, 1);

  return null;
}

interface ControllerEntry {
  group: THREE.Group;
  line: THREE.Line;
  tracked: boolean;
}

interface PointerVisuals {
  reticle: THREE.Object3D;
  progress: THREE.Object3D;
  ring: THREE.MeshBasicMaterial | null;
}

/**
 * Plain mutable state for the VR pointer. Kept outside React so the render
 * loop can update three.js objects freely every frame.
 */
class VrPointerEngine {
  private readonly raycaster = new THREE.Raycaster();
  private readonly targets: THREE.Object3D[] = [];
  private readonly origin = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly rotation = new THREE.Matrix4();
  private controllers: ControllerEntry[] = [];
  private hover: { object: THREE.Object3D | null; since: number; fired: boolean } = {
    object: null,
    since: 0,
    fired: false,
  };

  /** Set by a selection, cleared once the gaze has rested on nothing. */
  private awaitingRelease = false;

  private cast(scene: THREE.Scene, camera: THREE.Camera, from: THREE.Object3D | null) {
    if (from) {
      from.updateMatrixWorld();
      this.origin.setFromMatrixPosition(from.matrixWorld);
      this.rotation.extractRotation(from.matrixWorld);
      this.direction.set(0, 0, -1).applyMatrix4(this.rotation).normalize();
    } else {
      camera.getWorldPosition(this.origin);
      camera.getWorldDirection(this.direction);
    }

    this.raycaster.set(this.origin, this.direction);
    this.raycaster.camera = camera;
    const targets = collectSelectables(scene, this.targets);
    return this.raycaster.intersectObjects(targets, false)[0] ?? null;
  }

  activate(object: THREE.Object3D | null = this.hover.object) {
    const select = (object as VrSelectable | null)?.userData.vrSelect;
    if (select) {
      // Remember the target, so a gaze resting on a button fires only once.
      this.hover = { object, since: 0, fired: true };
      this.awaitingRelease = true;
      select();
    }
  }

  /** XR controllers: rays for tracked pointers, select events for all. */
  attachControllers(gl: THREE.WebGLRenderer, scene: THREE.Scene, getCamera: () => THREE.Camera) {
    const lineGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -1),
    ]);
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.7,
      depthTest: false,
    });
    const cleanups: Array<() => void> = [];

    for (const index of [0, 1]) {
      const group = gl.xr.getController(index);
      const line = new THREE.Line(lineGeometry, lineMaterial);
      line.renderOrder = 998;
      line.visible = false;
      group.add(line);
      scene.add(group);

      const entry: ControllerEntry = { group, line, tracked: false };
      this.controllers.push(entry);

      const onConnected = (event: { data?: XRInputSource }) => {
        entry.tracked = event.data?.targetRayMode === 'tracked-pointer';
        line.visible = entry.tracked;
      };
      const onDisconnected = () => {
        entry.tracked = false;
        line.visible = false;
      };
      const onSelect = () => {
        const hit = this.cast(scene, getCamera(), group);
        this.activate(hit?.object ?? this.hover.object);
      };

      group.addEventListener('connected', onConnected as never);
      group.addEventListener('disconnected', onDisconnected as never);
      group.addEventListener('select', onSelect as never);

      cleanups.push(() => {
        group.removeEventListener('connected', onConnected as never);
        group.removeEventListener('disconnected', onDisconnected as never);
        group.removeEventListener('select', onSelect as never);
        group.remove(line);
        scene.remove(group);
      });
    }

    return () => {
      cleanups.forEach(cleanup => cleanup());
      this.controllers = [];
      lineGeometry.dispose();
      lineMaterial.dispose();
    };
  }

  update(scene: THREE.Scene, camera: THREE.Camera, visuals: PointerVisuals) {
    const pointer = this.controllers.find(entry => entry.tracked)?.group ?? null;
    const hit = this.cast(scene, camera, pointer);
    const now = performance.now();
    const hitObject = hit?.object ?? null;

    if (hitObject !== this.hover.object) {
      this.hover = { object: hitObject, since: now, fired: false };
    }

    if (!hitObject && now - this.hover.since > RELEASE_MS) this.awaitingRelease = false;
    const blocked = this.awaitingRelease && hitObject?.userData.vrDeliberate === true;
    if (blocked) this.hover.since = now;

    // Dwell only for gaze; a controller user has a trigger.
    let fill = 0;
    if (hitObject && !pointer && !this.hover.fired && !blocked) {
      fill = Math.min(1, (now - this.hover.since) / DWELL_MS);
      if (fill >= 1) {
        this.activate(hitObject);
        fill = 0;
      }
    }

    const distance = hit ? hit.distance * 0.97 : RETICLE_IDLE_DISTANCE;
    visuals.reticle.position.copy(this.origin).addScaledVector(this.direction, distance);
    visuals.reticle.lookAt(this.origin);
    visuals.reticle.scale.setScalar(distance * RETICLE_ANGULAR_SIZE * (hitObject ? 1.4 : 1));
    visuals.progress.scale.setScalar(Math.max(0.0001, fill));
    if (visuals.ring) {
      visuals.ring.opacity = hitObject ? 1 : 0.65;
    }

    for (const entry of this.controllers) {
      if (entry.tracked) {
        entry.line.scale.z = entry.group === pointer && hit ? hit.distance : 60;
      }
    }
  }
}

/**
 * Gaze / controller pointer. A reticle follows the head (or the controller
 * ray); resting it on a hotspot fills the ring and activates it. A trigger
 * press, a headset select or a Cardboard screen tap activates immediately.
 */
export function VrPointer({ kind }: { kind: VrKind }) {
  const gl = useThree(state => state.gl);
  const scene = useThree(state => state.scene);
  const get = useThree(state => state.get);
  const reticleRef = useRef<THREE.Group>(null);
  const progressRef = useRef<THREE.Mesh>(null);
  const ringMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const [engine] = useState(() => new VrPointerEngine());

  useEffect(() => {
    if (kind !== 'xr') {
      return;
    }
    return engine.attachControllers(gl, scene, () => get().camera);
  }, [engine, get, gl, kind, scene]);

  // Cardboard's button (or a finger) taps the screen: select what is gazed at.
  useEffect(() => {
    if (kind !== 'cardboard') {
      return;
    }

    const element = gl.domElement.parentElement ?? gl.domElement;
    const onPointerDown = () => engine.activate();
    element.addEventListener('pointerdown', onPointerDown);
    return () => element.removeEventListener('pointerdown', onPointerDown);
  }, [engine, gl, kind]);

  useFrame(state => {
    if (reticleRef.current && progressRef.current) {
      engine.update(state.scene, state.camera, {
        reticle: reticleRef.current,
        progress: progressRef.current,
        ring: ringMaterialRef.current,
      });
    }
  });

  return (
    <group ref={reticleRef} renderOrder={999}>
      <mesh renderOrder={999}>
        <ringGeometry args={[0.8, 1.15, 40]} />
        <meshBasicMaterial
          ref={ringMaterialRef}
          color="#ffffff"
          transparent
          opacity={0.65}
          depthTest={false}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={progressRef} renderOrder={1000}>
        <circleGeometry args={[0.7, 40]} />
        <meshBasicMaterial
          color="#a855f7"
          transparent
          opacity={0.95}
          depthTest={false}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

/**
 * Starts an immersive-vr session on the R3F renderer. The reference space is
 * rotated so the headset starts out facing the direction the 2D view faced.
 */
export async function startXrSession(
  gl: THREE.WebGLRenderer,
  camera: THREE.Camera,
): Promise<XRSession> {
  const xr = navigator.xr;
  if (!xr) {
    throw new Error('WebXR is not available');
  }

  const session = await xr.requestSession('immersive-vr', {
    optionalFeatures: ['local-floor'],
  });

  gl.xr.enabled = true;
  gl.xr.setReferenceSpaceType('local');
  await gl.xr.setSession(session);

  const base = gl.xr.getReferenceSpace();
  if (base && typeof XRRigidTransform !== 'undefined') {
    const viewYaw = yawPitchFromQuaternion(camera.quaternion).yaw;
    const half = -viewYaw / 2;
    gl.xr.setReferenceSpace(
      base.getOffsetReferenceSpace(
        new XRRigidTransform(undefined, { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }),
      ),
    );
  }

  return session;
}

/** Restores the mono camera after an XR session overwrote its pose. */
export function resetCameraAfterXr(gl: THREE.WebGLRenderer, camera: THREE.Camera) {
  gl.xr.enabled = false;
  const perspective = camera as THREE.PerspectiveCamera;
  perspective.position.set(0, 0, 0.1);
  perspective.fov = DEFAULT_FOV;
  const size = gl.getSize(new THREE.Vector2());
  perspective.aspect = size.x / Math.max(1, size.y);
  perspective.updateProjectionMatrix();
}

function setCameraFov(camera: THREE.Camera, fov: number) {
  const perspective = camera as THREE.PerspectiveCamera;
  if (perspective.isPerspectiveCamera) {
    perspective.fov = fov;
    perspective.updateProjectionMatrix();
  }
}

function resetFullViewport(gl: THREE.WebGLRenderer) {
  const size = gl.getSize(new THREE.Vector2());
  gl.setScissorTest(false);
  gl.setScissor(0, 0, size.x, size.y);
  gl.setViewport(0, 0, size.x, size.y);
}
