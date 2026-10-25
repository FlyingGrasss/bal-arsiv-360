import { Euler, MathUtils, Quaternion, Vector3 } from "three";

export type OrientationSample = {
  alpha: number;
  beta: number;
  gamma: number;
  screenAngle: number;
  compassHeading: number | null;
  absolute: boolean;
};

const ZEE = new Vector3(0, 0, 1);
const Q1 = new Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));

/**
 * Converts a DeviceOrientation sample into the camera quaternion used by
 * Three.js. This is the standard DeviceOrientationControls composition:
 * intrinsic YXZ, then the -90° X correction for the device's camera axis,
 * then the screen-orientation correction.
 */
export function deviceOrientationToQuaternion(
  sample: OrientationSample,
): Quaternion {
  const alpha = MathUtils.degToRad(sample.alpha);
  const beta = MathUtils.degToRad(sample.beta);
  const gamma = MathUtils.degToRad(sample.gamma);
  const screen = MathUtils.degToRad(sample.screenAngle);

  const euler = new Euler(beta, alpha, -gamma, "YXZ");
  const quaternion = new Quaternion().setFromEuler(euler);
  quaternion.multiply(Q1);
  quaternion.multiply(new Quaternion().setFromAxisAngle(ZEE, -screen));
  return quaternion;
}

export function yawPitchFromQuaternion(quaternion: Quaternion): {
  yaw: number;
  pitch: number;
} {
  const euler = new Euler().setFromQuaternion(quaternion, "YXZ");
  return { yaw: euler.y, pitch: euler.x };
}

export function clampPitch(pitch: number): number {
  return MathUtils.clamp(pitch, -1.15, 1.15);
}

export function clampFov(fov: number): number {
  return MathUtils.clamp(fov, 45, 85);
}

export function shortestAngleDelta(from: number, to: number): number {
  let delta = (to - from) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}
