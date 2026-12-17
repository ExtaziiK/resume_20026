import { createNoise3D } from 'simplex-noise';
import { BufferAttribute, Color, IcosahedronGeometry, Quaternion, Vector3 } from 'three';
import type { PlanetBodyStyle } from '../../data/planets';
import { DEG, dirFromLatLon, lerp, mulberry32, smoothstep } from '../../lib/math';

const UP = new Vector3(0, 1, 0);

export interface Placement {
  position: Vector3;
  quaternion: Quaternion;
  dir: Vector3;
}

export interface PlanetBody {
  geometry: IcosahedronGeometry;
  /** Distance from the planet center to the terrain in a given direction. */
  surfaceRadius: (dir: Vector3) => number;
  /** Position + orientation (local +Y = surface normal) at lat/lon. */
  place: (lat: number, lon: number, lift?: number) => Placement;
  /** Same, from a direction (or any point) in planet-local space. */
  placeAt: (dirOrPoint: Vector3, lift?: number) => Placement;
  /** True when a direction falls in a flat "sea" area. */
  isSea: (dir: Vector3) => boolean;
}

/** Low-poly planet: displaced icosphere, one flat color per face, flat polar landing cap. */
export function buildPlanetBody(R: number, style: PlanetBodyStyle): PlanetBody {
  const rnd = mulberry32(style.seed);
  const noise = createNoise3D(rnd);
  const capInner = Math.cos(13 * DEG);
  const capOuter = Math.cos(27 * DEG);

  const heightAt = (d: Vector3) => {
    let n = 0;
    let a = 1;
    let f = style.freq;
    let norm = 0;
    for (let o = 0; o < 3; o++) {
      n += a * noise(d.x * f + o * 7.1, d.y * f - o * 3.7, d.z * f + o * 1.3);
      norm += a;
      a *= 0.5;
      f *= 2.15;
    }
    n /= norm;
    if (style.sea !== undefined) n = Math.max(n, style.sea);
    // flatten the north pole so the landing pad sits on level ground
    return lerp(n, 0, smoothstep(capOuter, capInner, d.y));
  };

  const geometry = new IcosahedronGeometry(R, style.detail);
  const pos = geometry.attributes.position as BufferAttribute;
  const heights = new Float32Array(pos.count);
  const v = new Vector3();
  let hmin = Infinity;
  let hmax = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const h = heightAt(v);
    heights[i] = h;
    if (h < hmin) hmin = h;
    if (h > hmax) hmax = h;
    v.multiplyScalar(R * (1 + style.amp * h));
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  const bands = style.bands.map((b) => ({ t: b.t, c: new Color(b.color) }));
  const colors = new Float32Array(pos.count * 3);
  const c = new Color();
  const range = Math.max(hmax - hmin, 1e-5);
  for (let f = 0; f < pos.count; f += 3) {
    const h = (heights[f] + heights[f + 1] + heights[f + 2]) / 3;
    const t = (h - hmin) / range;
    let bi = 0;
    for (let b = 0; b < bands.length; b++) if (t >= bands[b].t) bi = b;
    c.copy(bands[bi].c).offsetHSL((rnd() - 0.5) * 0.012, 0, (rnd() - 0.5) * 0.05);
    for (let k = 0; k < 3; k++) {
      colors[(f + k) * 3] = c.r;
      colors[(f + k) * 3 + 1] = c.g;
      colors[(f + k) * 3 + 2] = c.b;
    }
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  const surfaceRadius = (dir: Vector3) => R * (1 + style.amp * heightAt(dir));

  const placeAt = (p: Vector3, lift = 0): Placement => {
    const dir = p.clone().normalize();
    // faces are chords: sink objects a little so they never float above the terrain
    const r = surfaceRadius(dir) - R * 0.012 + lift;
    return {
      position: dir.clone().multiplyScalar(r),
      quaternion: new Quaternion().setFromUnitVectors(UP, dir),
      dir,
    };
  };
  const place = (lat: number, lon: number, lift = 0) => placeAt(dirFromLatLon(lat, lon), lift);
  const seaLevel = style.sea;
  const isSea = (dir: Vector3) => seaLevel !== undefined && surfaceRadius(dir) <= R * (1 + style.amp * seaLevel) + 1e-4;

  return { geometry, surfaceRadius, place, placeAt, isSea };
}
