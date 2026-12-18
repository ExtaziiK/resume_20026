import { Vector3 } from 'three';
import { anchorOf, CAREER_KEYS } from '../data/anchors';
import { PLANETS, type PlanetDef } from '../data/planets';
import type { PlanetId } from '../data/types';
import { DEG, forwardFromYaw, rotY, yawFromDir } from '../lib/math';
import { GEAR_HEIGHT } from '../state/runtime';

export const UP = new Vector3(0, 1, 0);
export const PAD_TOP = 0.36;

export const BASE_FOV = 52;

/** What the camera framing depends on about the screen; the camera rig keeps it current. */
export const viewport = { aspect: 16 / 9 };

/**
 * Vertical field of view for an aspect ratio. A phone held upright would see a
 * very narrow slice of space at 52 degrees, so its view widens until about 38
 * degrees fit across.
 */
export function baseFov(aspect: number) {
  if (aspect >= 1) return BASE_FOV;
  const v = (2 * Math.atan(Math.tan(19 * DEG) / aspect)) / DEG;
  return Math.min(Math.max(v, BASE_FOV), 74);
}

/** World-space geometry of a planet, shared by physics, camera and sequences. */
export interface PlanetFrame {
  id: PlanetId;
  def: PlanetDef;
  center: Vector3;
  R: number;
  /** Unit XZ vector: the side of the planet designed to face the camera. */
  front: Vector3;
  /** rotation.y of the planet group so that its local +Z points to `front`. */
  groupYaw: number;
  /** Ship resting position on the landing pad (north pole). */
  rest: Vector3;
  /** Hover point above the pad. */
  hover: Vector3;
  /** Ship yaw once landed (nose turned towards the camera, 3/4 view). */
  landYaw: number;
  /** Autopilot arrival point. */
  approach: Vector3;
  /** Proximity radius (from the center) for the "explore" prompt. */
  range: number;
}

function buildFrame(def: PlanetDef): PlanetFrame {
  const a = def.orbit.angle * DEG;
  const center = new Vector3(Math.cos(a) * def.orbit.radius, def.orbit.y, -Math.sin(a) * def.orbit.radius);
  const toCore = new Vector3(-center.x, 0, -center.z).normalize();
  const front = rotY(toCore, def.frontOffset * DEG).normalize();
  const groupYaw = Math.atan2(front.x, front.z);
  const R = def.radius;
  const rest = center.clone().add(new Vector3(0, R + PAD_TOP + GEAR_HEIGHT, 0));
  const hover = rest.clone().add(new Vector3(0, 3.2, 0));
  const noseDir = rotY(front, 38 * DEG);
  return {
    id: def.id,
    def,
    center,
    R,
    front,
    groupYaw,
    rest,
    hover,
    landYaw: yawFromDir(noseDir.x, noseDir.z),
    approach: center.clone().addScaledVector(front, R + 10),
    range: R + 15,
  };
}

export const FRAMES = Object.fromEntries(PLANETS.map((p) => [p.id, buildFrame(p)])) as Record<PlanetId, PlanetFrame>;
export const FRAME_LIST = PLANETS.map((p) => FRAMES[p.id]);

/** Transform a point from a planet's local space (front = +Z) to world space. */
export function planetLocalToWorld(f: PlanetFrame, local: Vector3, out = new Vector3()) {
  return out.copy(local).applyAxisAngle(UP, f.groupYaw).add(f.center);
}

// ---------------------------------------------------------------------------
// Camera poses shared by the camera rig and the scripted sequences.

/** Chase camera: far back and above, so the ship and planets read as a small toy world. */
export const FOLLOW = { dist: 25, pitch: 0.42, height: 1.0, lookUp: 2.4, lookAhead: 9 };

export function followPose(shipPos: Vector3, yaw: number, outPos: Vector3, outLook: Vector3, dist = FOLLOW.dist, pitch = FOLLOW.pitch) {
  outPos
    .set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist + FOLLOW.height, Math.cos(yaw) * Math.cos(pitch) * dist)
    .add(shipPos);
  forwardFromYaw(yaw, outLook).multiplyScalar(FOLLOW.lookAhead).add(shipPos);
  outLook.y += followLookUp();
}

/** On a tall screen the chase camera aims lower, lifting the ship clear of the touch controls. */
export const followLookUp = () => (viewport.aspect < 0.8 ? 0.5 : FOLLOW.lookUp);

/**
 * The part of the screen the information panel and the top bar leave free while
 * landed, as insets in fractions of the viewport.
 */
export interface PanelLayout {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Must match the CSS of the planet panel (PlanetPanel.tsx) and the top bar (TopNav.tsx). */
export function panelLayout(w: number, h: number): PanelLayout {
  if (w < 768) return { left: 0, right: 0, top: 66 / h, bottom: Math.min(0.58, (h * 0.56 + 8) / h) };
  const pw = Math.min(448, w * 0.4) + 28;
  return { left: 0, right: pw / w, top: 80 / h, bottom: 0 };
}

const LANDED_ZOOM_OUT = 1.45;

/**
 * Where the landed close-up aims besides the planet itself: on Career it turns
 * towards the selected station of the timeline. Returns the yaw offset and
 * writes the focus shift (world space, zero elsewhere) to `outFocus`. Shared by
 * the landing, which ends on this framing, and the camera rig, which holds it.
 */
export function landedAim(f: PlanetFrame, careerStep: number, outFocus: Vector3): number {
  if (f.id !== 'career') {
    outFocus.set(0, 0, 0);
    return 0;
  }
  const a = anchorOf('career', CAREER_KEYS[careerStep] ?? CAREER_KEYS[CAREER_KEYS.length - 1]);
  outFocus.copy(a.pos).applyAxisAngle(UP, f.groupYaw).multiplyScalar(0.28);
  return Math.atan2(a.pos.x, a.pos.z) * 0.55;
}

const _dirH = new Vector3();
const _dir = new Vector3();
const _base = new Vector3();
const _fwd = new Vector3();
const _right = new Vector3();
const _up = new Vector3();

/**
 * Cinematic close-up of a landed planet, framed inside the part of the screen
 * that the information panel leaves free (so the ship is never hidden).
 */
export function landedPose(
  f: PlanetFrame,
  aspect: number,
  fovDeg: number,
  panel: PanelLayout,
  yawOffset: number,
  pitchOffset: number,
  outPos: Vector3,
  outTarget: Vector3,
  focus?: Vector3,
) {
  const elev = ((f.def.viewElevation ?? 24) * DEG + pitchOffset);
  rotY(f.front, yawOffset, _dirH);
  _dir.copy(_dirH).multiplyScalar(Math.cos(elev)).addScaledVector(UP, Math.sin(elev));

  const visW = 1 - panel.left - panel.right;
  const visH = 1 - panel.top - panel.bottom;
  const tanHalf = Math.tan((fovDeg * DEG) / 2);
  // LANDED_ZOOM_OUT leaves space round the planet, in keeping with the far chase camera.
  const extent = f.R * (f.def.frameExtent ?? 1.6) * LANDED_ZOOM_OUT;
  const dist = Math.min(Math.max(extent / Math.min(tanHalf * visH, tanHalf * aspect * visW), f.R * 2.4), f.R * 12);

  _base.copy(f.center).addScaledVector(UP, f.R * 0.32);
  if (focus) _base.add(focus);
  outPos.copy(_base).addScaledVector(_dir, dist);

  // Shift the look target so `_base` lands in the centre of the free area
  // (its centre in normalised device coordinates).
  const cx = panel.left - panel.right;
  const cy = panel.bottom - panel.top;
  _fwd.copy(_base).sub(outPos).normalize();
  _right.crossVectors(_fwd, UP).normalize();
  _up.crossVectors(_right, _fwd).normalize();
  const halfH = dist * tanHalf;
  const halfW = halfH * aspect;
  outTarget.copy(_base).addScaledVector(_right, -cx * halfW).addScaledVector(_up, -cy * halfH);
}

/** Spherical coordinates of a point around a center: [azimuth, elevation, radius]. */
export function toSpherical(p: Vector3, c: Vector3): [number, number, number] {
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const dz = p.z - c.z;
  const r = Math.max(Math.hypot(dx, dy, dz), 1e-4);
  return [Math.atan2(dx, dz), Math.asin(Math.max(-1, Math.min(1, dy / r))), r];
}

export function fromSpherical(az: number, el: number, r: number, c: Vector3, out = new Vector3()) {
  return out.set(Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r).add(c);
}
