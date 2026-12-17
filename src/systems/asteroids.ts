import { CORE } from '../data/planets';
import { mulberry32, TAU } from '../lib/math';
import { FRAME_LIST } from './frames';

export interface Rock {
  x: number;
  y: number;
  z: number;
  s: number;
  rx: number;
  ry: number;
  rz: number;
  spin: number;
  color: string;
}

const PALETTE = ['#b69cff', '#ff9bcb', '#ffb199', '#86f0cc', '#93b8ff', '#ffd27a', '#c7a8ff', '#a9a3d6', '#f4b3ff'];

function makeBelt(): Rock[] {
  const rnd = mulberry32(2024);
  const rocks: Rock[] = [];
  for (let i = 0; i < 170; i++) {
    const a = rnd() * TAU;
    const r = 20 + rnd() * 18 + Math.sin(a * 3) * 1.5;
    rocks.push({
      x: Math.cos(a) * r,
      y: (rnd() - 0.5) * 5,
      z: Math.sin(a) * r,
      s: 0.35 + rnd() ** 2 * 1.3,
      rx: rnd() * TAU,
      ry: rnd() * TAU,
      rz: rnd() * TAU,
      spin: (rnd() - 0.5) * 0.8,
      color: PALETTE[Math.floor(rnd() * PALETTE.length)],
    });
  }
  return rocks;
}

function makeField(): Rock[] {
  const rnd = mulberry32(77);
  const rocks: Rock[] = [];
  let guard = 0;
  while (rocks.length < 240 && guard++ < 5000) {
    const a = rnd() * TAU;
    const r = 55 + rnd() * 190;
    const side = rnd() < 0.5 ? -1 : 1;
    const y = side * (10 + rnd() ** 1.5 * 70);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const clear = FRAME_LIST.every((f) => Math.hypot(x - f.center.x, y - f.center.y, z - f.center.z) > f.R * 2.6 + 8);
    if (!clear) continue;
    rocks.push({
      x,
      y,
      z,
      s: 0.5 + rnd() ** 2 * 2.8,
      rx: rnd() * TAU,
      ry: rnd() * TAU,
      rz: rnd() * TAU,
      spin: (rnd() - 0.5) * 0.5,
      color: PALETTE[Math.floor(rnd() * PALETTE.length)],
    });
  }
  return rocks;
}

export const BELT = makeBelt();
export const FIELD = makeField();
export const BELT_SPEED = 0.018;
export const BELT_OUTER = CORE.clearance;
