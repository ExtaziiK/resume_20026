import { Vector3 } from 'three';
import { CORE, DOCK, WORLD_RADIUS } from '../data/planets';
import type { PlanetId } from '../data/types';
import { clamp, damp, forwardFromYaw, smoothstep } from '../lib/math';
import { input, ship } from '../state/runtime';
import { BELT, BELT_OUTER, BELT_SPEED } from './asteroids';
import { EXTRA_COLLIDERS } from './colliders';
import { FRAME_LIST } from './frames';

export const FLIGHT = {
  maxSpeed: 26,
  boostSpeed: 46,
  accel: 22,
  boostAccel: 40,
  reverseMax: 9,
  turnRate: 1.85,
  drag: 0.7,
  grip: 3.4,
  shipRadius: 1.2,
};

const fwd = new Vector3();
const lat = new Vector3();
const d = new Vector3();

export interface FlightResult {
  bumped: boolean;
  boundary: boolean;
}

/** Arcade flight model: thrust along the nose, lateral grip, soft speed caps. */
export function stepFlight(dt: number, time: number): FlightResult {
  const thrustIn = clamp(input.keyThrust + input.joyY, -1, 1);
  const turnIn = clamp(input.keyTurn + input.joyX, -1, 1);
  const boosting = input.keyBoost || input.touchBoost;
  const thrust = boosting ? Math.max(thrustIn, 1) : thrustIn;

  // --- steering
  const speed01 = clamp(ship.speed / FLIGHT.boostSpeed, 0, 1);
  const turnRate = FLIGHT.turnRate * (1 - 0.22 * speed01);
  ship.yawRate = damp(ship.yawRate, -turnIn * turnRate, 7, dt);
  ship.yaw += ship.yawRate * dt;

  // --- velocity
  forwardFromYaw(ship.yaw, fwd);
  let vF = ship.vel.x * fwd.x + ship.vel.z * fwd.z;
  lat.set(ship.vel.x - fwd.x * vF, 0, ship.vel.z - fwd.z * vF);

  const cap = boosting ? FLIGHT.boostSpeed : FLIGHT.maxSpeed;
  if (thrust > 0) {
    vF += thrust * (boosting ? FLIGHT.boostAccel : FLIGHT.accel) * dt;
  } else if (thrust < 0) {
    vF += thrust * FLIGHT.accel * (vF > 0 ? 1.4 : 0.7) * dt;
  }
  vF *= Math.exp(-(Math.abs(thrust) < 0.01 ? FLIGHT.drag : 0.12) * dt);
  if (vF > cap) vF = damp(vF, cap, 2.2, dt);
  if (vF < -FLIGHT.reverseMax) vF = -FLIGHT.reverseMax;
  lat.multiplyScalar(Math.exp(-FLIGHT.grip * dt));

  // --- altitude assist: ease towards the height of the closest planet
  let targetY = 0;
  let bestW = 0;
  for (const f of FRAME_LIST) {
    const dist = Math.hypot(ship.pos.x - f.center.x, ship.pos.z - f.center.z);
    const w = smoothstep(f.R + 70, f.R + 20, dist);
    if (w > bestW) {
      bestW = w;
      targetY = f.center.y * w;
    }
  }
  const vy = damp(ship.vel.y, clamp((targetY - ship.pos.y) * 1.1, -6, 6), 3, dt);

  ship.vel.set(fwd.x * vF + lat.x, vy, fwd.z * vF + lat.z);

  // --- soft world boundary
  let boundary = false;
  const r = Math.hypot(ship.pos.x, ship.pos.z);
  if (r > WORLD_RADIUS) {
    boundary = true;
    const k = (r - WORLD_RADIUS) * 1.6 * dt;
    ship.vel.x -= (ship.pos.x / r) * k * 10;
    ship.vel.z -= (ship.pos.z / r) * k * 10;
  }

  ship.pos.addScaledVector(ship.vel, dt);
  if (r > WORLD_RADIUS + 30) {
    const s = (WORLD_RADIUS + 30) / r;
    ship.pos.x *= s;
    ship.pos.z *= s;
  }

  const bumped = resolveCollisions(time);

  // --- presentation
  ship.speed = ship.vel.length();
  const accelSign = thrust > 0.05 ? 1 : thrust < -0.05 ? -1 : 0;
  ship.bank = damp(ship.bank, clamp(ship.yawRate * 0.42, -0.7, 0.7), 6, dt);
  ship.pitch = damp(ship.pitch, clamp(ship.vel.y * 0.05 + accelSign * 0.05, -0.3, 0.3), 4, dt);
  ship.boost = damp(ship.boost, boosting ? 1 : 0, 4, dt);
  const engineTarget = 0.28 + 0.62 * Math.max(0, thrust) + 0.15 * Math.abs(turnIn) + ship.boost * 0.35;
  ship.engine = damp(ship.engine, engineTarget, 5, dt);
  ship.hover = damp(ship.hover, 1, 2, dt);
  ship.traveled += ship.speed * dt;

  return { bumped, boundary };
}

function pushOut(cx: number, cy: number, cz: number, radius: number): boolean {
  d.set(ship.pos.x - cx, ship.pos.y - cy, ship.pos.z - cz);
  const dist = d.length();
  if (dist >= radius || dist < 1e-5) return false;
  d.multiplyScalar(1 / dist);
  ship.pos.set(cx + d.x * radius, cy + d.y * radius, cz + d.z * radius);
  const vn = ship.vel.dot(d);
  if (vn < 0) {
    ship.vel.addScaledVector(d, -vn * 1.35);
    ship.shake = Math.min(1, ship.shake + Math.min(0.6, -vn * 0.03));
    return -vn > 4;
  }
  return false;
}

/** Sphere collisions against planets, the core, the dock and the inner belt. */
export function resolveCollisions(time: number): boolean {
  const sr = FLIGHT.shipRadius;
  let bumped = false;
  for (const f of FRAME_LIST) bumped = pushOut(f.center.x, f.center.y, f.center.z, f.R * 1.08 + sr) || bumped;
  bumped = pushOut(0, 0, 0, CORE.radius + 2 + sr) || bumped;
  bumped = pushOut(DOCK.position[0], DOCK.position[1] - 1.2, DOCK.position[2], DOCK.radius + sr) || bumped;
  for (const c of EXTRA_COLLIDERS) bumped = pushOut(c.x, c.y, c.z, c.r + sr) || bumped;

  if (Math.hypot(ship.pos.x, ship.pos.z) < BELT_OUTER + 4) {
    const a = time * BELT_SPEED;
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (const rock of BELT) {
      const x = rock.x * c + rock.z * s;
      const z = -rock.x * s + rock.z * c;
      bumped = pushOut(x, rock.y, z, rock.s * 1.05 + sr * 0.8) || bumped;
    }
  }
  return bumped;
}

/** Proximity: nearest planets by surface distance, with hysteresis for focus. */
export function computeProximity(current: PlanetId | null) {
  const list: { id: PlanetId; dist: number }[] = [];
  let focus: PlanetId | null = null;
  let best = Infinity;
  for (const f of FRAME_LIST) {
    const dist = ship.pos.distanceTo(f.center) - f.R;
    list.push({ id: f.id, dist });
    const limit = f.range - f.R + (current === f.id ? 5 : 0);
    if (dist < limit && dist < best) {
      best = dist;
      focus = f.id;
    }
  }
  list.sort((a, b) => a.dist - b.dist);
  return { focus, list };
}
