import { Vector3, type Curve } from 'three';
import { DOCK } from '../data/planets';
import type { PlanetId } from '../data/types';

/** Height of the ship's origin above the ground when its landing gear is deployed. */
export const GEAR_HEIGHT = 0.9;

/** Ship state, written by the flight physics or by scripted GSAP sequences. */
export const ship = {
  pos: new Vector3(DOCK.position[0], DOCK.position[1] + GEAR_HEIGHT, DOCK.position[2]),
  vel: new Vector3(),
  yaw: 0,
  yawRate: 0,
  bank: 0,
  pitch: 0,
  speed: 0,
  /** 0..1 visual engine power (flames, particles, glow). */
  engine: 0,
  /** 1 = landing gear deployed, 0 = retracted. */
  gear: 1,
  /** 0..1 smoothed boost amount. */
  boost: 0,
  /** Idle floating amplitude (0 when resting on a pad). */
  hover: 0,
  /** Vertical squash for touchdown (1 = none). */
  squash: 1,
  /** Camera shake impulse. */
  shake: 0,
  /** When true, the flight physics drive the ship. */
  controlled: false,
  /** Distance flown under manual control (tutorial). */
  traveled: 0,
};

/** Normalized player input. */
export const input = {
  keyThrust: 0,
  keyTurn: 0,
  keyBoost: false,
  joyX: 0,
  joyY: 0,
  touchBoost: false,
  /** Pointer position over the canvas in [-1, 1] (mouse only). */
  pointerX: 0,
  pointerY: 0,
  pointerInside: false,
};

export type CamMode = 'intro' | 'cinematic' | 'follow' | 'landed';

/** Camera rig. In 'cinematic' mode, pos/target are written by GSAP timelines. */
export const cam = {
  mode: 'intro' as CamMode,
  pos: new Vector3(260, 140, 40),
  target: new Vector3(0, -10, 0),
  /** Last look-at point actually used (for seamless hand-offs). */
  look: new Vector3(0, -10, 0),
  /** Follow-camera spherical state around the ship. */
  yaw: 0,
  pitch: 0.3,
  dist: 9,
  /** User look-around offsets (drag), relaxed back to 0 when idle. */
  dragYaw: 0,
  dragPitch: 0,
  dragging: false,
  lastDrag: 0,
  zoom: 1,
  /** Set when switching to follow mode, so the rig initialises from the current camera. */
  needsSync: true,
  /** Time-based drift envelope for the landed close-up. */
  drift: 0,
};

/** Misc. shared per-frame values. */
export const world = {
  time: 0,
  /** Animation clock for decorations (slowed down when reduced motion is on). */
  anim: 0,
  /** 1 normally, ~0.25 with reduced motion. */
  motion: 1,
  hover: null as PlanetId | null,
  /** Time at which the last touchdown happened (for the dust ring). */
  touchdownAt: -100,
  touchdownPlanet: null as PlanetId | null,
  fps: 60,
};

export function resetInput() {
  input.keyThrust = 0;
  input.keyTurn = 0;
  input.keyBoost = false;
  input.joyX = 0;
  input.joyY = 0;
  input.touchBoost = false;
}

/** The autopilot's planned route (drawn as glowing breadcrumbs, shown on the minimap). */
export const nav = {
  path: null as Curve<Vector3> | null,
  /** Incremented each time a new route is planned. */
  version: 0,
  /** Arc-length progress (0..1) of the ship along the route. */
  progress: 0,
};
