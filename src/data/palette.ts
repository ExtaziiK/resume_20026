import type { PlanetId } from './types';

/**
 * The signature colour of each planet: its atmosphere, landing lights, map
 * dot and panel accent, and the dominant colour of its landscape.
 *
 * They were picked so that no two planets look alike: the CIEDE2000 colour
 * difference between any two of them is at least 30 (a difference of about
 * 10 already reads as "another colour"). Check that again when changing one.
 * Space itself, the ship, the dock and the satellites stay neutral.
 */
export const PLANET_COLORS: Record<PlanetId, string> = {
  identity: '#147ed6', // ocean blue
  ai: '#9827f1', // crystal purple
  cloud: '#15ecce', // lagoon turquoise
  devops: '#f93611', // lava red
  engineering: '#44962c', // forest green
  career: '#f8cd44', // desert gold
  education: '#cbd6fa', // ice
  contact: '#f679ad', // coral pink
};

interface HSL {
  h: number;
  s: number;
  l: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function toHsl(hex: string): HSL {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d < 1e-6) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: clamp(s, 0, 1), l };
}

function toHex({ h, s, l }: HSL): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v: number) =>
    Math.round(clamp(v + m, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** The hue of `base` at a given lightness, with its saturation scaled by `sat`. */
export function shade(base: string, l: number, sat = 1): string {
  const b = toHsl(base);
  return toHex({ h: b.h, s: clamp(b.s * sat, 0, 1), l: clamp(l, 0, 1) });
}

/** The companion colour used for rims, labels and map dots. */
export const light = (base: string) => shade(base, 0.74, 0.95);
