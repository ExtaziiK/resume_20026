/**
 * The colour system of the galaxy: five hues, nothing else.
 *
 * Every planet is painted in ONE of these hues (several shades of it) plus
 * neutral whites and greys. Space itself, the ship, the dock and the
 * satellites stay neutral, so the planets are the only colour in the scene.
 */
export const HUES = {
  blue: '#4d8bff',
  violet: '#8f72f2',
  teal: '#22b4bd',
  coral: '#f2734f',
  amber: '#efab37',
} as const;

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

/** The lighter companion colour used for rims, labels and map dots. */
export const light = (base: string) => shade(base, 0.74, 0.95);

/**
 * Terrain bands for a planet, darkest (low ground) to lightest (peaks),
 * all in the planet's hue. `ts` are the normalized heights where bands start.
 */
export function planetBands(base: string, ts: [number, number, number, number, number]) {
  const L = [0.3, 0.42, 0.55, 0.69, 0.9];
  const S = [0.78, 0.9, 0.95, 0.8, 0.42];
  return ts.map((t, i) => ({ t, color: shade(base, L[i], S[i]) }));
}

/**
 * Returns a mapper that repaints any decoration colour in the hue of `base`:
 * near-neutral colours (whites, greys) stay neutral, every other colour keeps
 * its lightness but takes the planet's hue. One planet, one hue.
 */
export function toneFor(base: string) {
  const b = toHsl(base);
  const cache = new Map<string, string>();
  return (hex: string): string => {
    let out = cache.get(hex);
    if (out) return out;
    const c = toHsl(hex);
    if (c.s < 0.18 || c.l > 0.93 || c.l < 0.06) out = toHex({ h: b.h, s: Math.min(c.s, 0.06), l: c.l });
    else out = toHex({ h: b.h, s: clamp(b.s * (0.5 + 0.5 * c.s), 0.3, 0.92), l: clamp(c.l, 0.2, 0.88) });
    cache.set(hex, out);
    return out;
  };
}
