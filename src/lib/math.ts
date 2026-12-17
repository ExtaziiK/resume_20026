import { Vector3 } from 'three';

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Frame-rate independent exponential smoothing. */
export const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt));

export function wrapAngle(a: number) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}
export const angleDelta = (from: number, to: number) => wrapAngle(to - from);
export const lerpAngle = (a: number, b: number, t: number) => a + angleDelta(a, b) * t;
export const dampAngle = (a: number, b: number, lambda: number, dt: number) =>
  a + angleDelta(a, b) * (1 - Math.exp(-lambda * dt));

export function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Ships and cameras face -Z at yaw 0. */
export function forwardFromYaw(yaw: number, out = new Vector3()) {
  return out.set(-Math.sin(yaw), 0, -Math.cos(yaw));
}
export const yawFromDir = (x: number, z: number) => Math.atan2(-x, -z);

/** Rotate a vector around +Y (same convention as Object3D.rotation.y). */
export function rotY(v: Vector3, angle: number, out = new Vector3()) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return out.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Cubic Hermite ease: starts with slope m0 (so a moving ship keeps its speed),
 * ends at rest. Monotonic for m0 in [0, 3].
 */
export function hermiteEase(m0: number) {
  const m = clamp(m0, 0, 3);
  return (t: number) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return (t3 - 2 * t2 + t) * m + (-2 * t3 + 3 * t2);
  };
}

/** Direction on a sphere from latitude/longitude (degrees). lon 0 faces +Z. */
export function dirFromLatLon(lat: number, lon: number, out = new Vector3()) {
  const la = lat * DEG;
  const lo = lon * DEG;
  return out.set(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
}
