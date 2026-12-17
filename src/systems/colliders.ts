import { Vector3 } from 'three';
import type { PlanetId } from '../data/types';
import { FRAMES, planetLocalToWorld } from './frames';

export interface Sphere {
  x: number;
  y: number;
  z: number;
  r: number;
}

const byPlanet = new Map<PlanetId, Sphere[]>();
/** Flattened list read by the physics every frame. */
export const EXTRA_COLLIDERS: Sphere[] = [];

/** Register solid spheres in a planet's local space (front = +Z). */
export function setPlanetColliders(id: PlanetId, spheres: [number, number, number, number][]) {
  const f = FRAMES[id];
  const tmp = new Vector3();
  byPlanet.set(
    id,
    spheres.map(([x, y, z, r]) => {
      planetLocalToWorld(f, tmp.set(x, y, z), tmp);
      return { x: tmp.x, y: tmp.y, z: tmp.z, r };
    }),
  );
  EXTRA_COLLIDERS.length = 0;
  for (const list of byPlanet.values()) EXTRA_COLLIDERS.push(...list);
}
