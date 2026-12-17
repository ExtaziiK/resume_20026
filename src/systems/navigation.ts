import { CatmullRomCurve3, Vector3, type Curve } from 'three';
import { CORE, DOCK } from '../data/planets';
import type { PlanetId } from '../data/types';
import { forwardFromYaw, lerp } from '../lib/math';
import { FRAME_LIST } from './frames';

/** Cylindrical obstacles on the XZ plane used by the autopilot planner. */
interface Obstacle {
  x: number;
  z: number;
  r: number;
  id?: PlanetId;
}

const OBSTACLES: Obstacle[] = [
  { x: 0, z: 0, r: CORE.clearance },
  { x: DOCK.position[0], z: DOCK.position[2], r: DOCK.radius + 3 },
  ...FRAME_LIST.map((f) => ({ x: f.center.x, z: f.center.z, r: f.R * (f.def.outer ?? 1.45) + 4, id: f.id })),
];

function insideAny(p: Vector3, margin = 0): Obstacle | null {
  for (const o of OBSTACLES) {
    if (Math.hypot(p.x - o.x, p.z - o.z) < o.r + margin) return o;
  }
  return null;
}

/** First obstacle crossed by segment a→b (closest to a). */
function firstHit(a: Vector3, b: Vector3) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz || 1e-6;
  let best: { o: Obstacle; t: number; px: number; pz: number } | null = null;
  for (const o of OBSTACLES) {
    let t = ((o.x - a.x) * dx + (o.z - a.z) * dz) / len2;
    t = Math.min(1, Math.max(0, t));
    const px = a.x + dx * t;
    const pz = a.z + dz * t;
    if (Math.hypot(px - o.x, pz - o.z) < o.r && t > 0.001 && t < 0.999) {
      if (!best || t < best.t) best = { o, t, px, pz };
    }
  }
  return best;
}

function avoid(a: Vector3, b: Vector3, depth: number, out: Vector3[]) {
  const hit = firstHit(a, b);
  if (!hit || depth > 5) return;
  const { o } = hit;
  let nx = hit.px - o.x;
  let nz = hit.pz - o.z;
  let nl = Math.hypot(nx, nz);
  if (nl < 0.5) {
    // Segment goes straight through the center: detour to its left.
    nx = -(b.z - a.z);
    nz = b.x - a.x;
    nl = Math.hypot(nx, nz) || 1;
  }
  const r = o.r + 6;
  const w = new Vector3(o.x + (nx / nl) * r, lerp(a.y, b.y, hit.t), o.z + (nz / nl) * r);
  avoid(a, w, depth + 1, out);
  out.push(w);
  avoid(w, b, depth + 1, out);
}

/**
 * Smooth, obstacle-free flight path from the ship's current pose to `end`,
 * arriving with direction `endDir`.
 */
export function planPath(start: Vector3, startYaw: number, end: Vector3, endDir: Vector3): CatmullRomCurve3 {
  const fwd = forwardFromYaw(startYaw);
  const preEnd = end.clone().addScaledVector(endDir, -14);
  const pts: Vector3[] = [start.clone()];

  const toTarget = preEnd.clone().sub(start).setY(0);
  const distToTarget = toTarget.length();
  toTarget.normalize();
  const facing = fwd.dot(toTarget);

  // A short lead-in along the current heading keeps the hand-off smooth.
  if (distToTarget > 24) {
    const lead = start.clone().addScaledVector(fwd, 9);
    if (!insideAny(lead)) pts.push(lead);
    if (facing < -0.2) {
      // Target is behind: make a wide U-turn towards its side.
      const side = new Vector3(-fwd.z, 0, fwd.x);
      if (side.dot(toTarget) < 0) side.negate();
      const turn = start.clone().addScaledVector(fwd, 14).addScaledVector(side, 14);
      if (!insideAny(turn)) pts.push(turn);
    }
  }

  const tail = pts[pts.length - 1];
  const via: Vector3[] = [];
  avoid(tail, preEnd, 0, via);
  pts.push(...via, preEnd, end.clone());

  // Remove points that are too close to each other (centripetal Catmull-Rom dislikes them).
  const clean: Vector3[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].distanceTo(clean[clean.length - 1]) > 4 || i === pts.length - 1) clean.push(pts[i]);
  }
  if (clean.length < 2) clean.push(end.clone());

  const curve = new CatmullRomCurve3(clean, false, 'centripetal');
  curve.arcLengthDivisions = 400;
  return curve;
}

/** Push the inner control points of a curve upwards until it clears a sphere. */
export function ensureClearance(
  curve: Curve<Vector3> & { v1: Vector3; v2: Vector3 },
  center: Vector3,
  minDist: number,
) {
  const p = new Vector3();
  for (let iter = 0; iter < 8; iter++) {
    let worst = Infinity;
    for (let i = 1; i < 32; i++) {
      curve.getPoint(i / 32, p);
      worst = Math.min(worst, p.distanceTo(center));
    }
    if (worst >= minDist) return;
    const lift = minDist - worst + 1.2;
    curve.v1.y += lift;
    curve.v2.y += lift;
  }
}
