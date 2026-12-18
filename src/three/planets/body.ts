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

/** A place on the surface that must stay above the liquid (a structure stands there). */
export interface DrySpot {
  dir: Vector3;
  /** Angular radius (radians) that is fully raised, and where the raise has faded out. */
  inner: number;
  outer: number;
}

export interface PlanetBody {
  geometry: IcosahedronGeometry;
  /** Terrain height (noise units, the landing pad sits at 0) in a direction. */
  heightAt: (dir: Vector3) => number;
  /** Distance from the planet center to the terrain in a given direction. */
  surfaceRadius: (dir: Vector3) => number;
  /** Position + orientation (local +Y = surface normal) at lat/lon. */
  place: (lat: number, lon: number, lift?: number) => Placement;
  /** Same, from a direction (or any point) in planet-local space. */
  placeAt: (dirOrPoint: Vector3, lift?: number) => Placement;
  /** True when a direction falls under (or right at the edge of) the liquid. */
  isSea: (dir: Vector3) => boolean;
}

/** How far above the liquid a dry spot is raised, in noise units. */
const DRY_MARGIN = 0.08;

/**
 * Low-poly planet: displaced icosphere, one flat color per face, flat polar
 * landing cap. Faces take the colour of their height band, with patches of
 * the band's second colour where a slow "biome" noise is high.
 */
export function buildPlanetBody(R: number, style: PlanetBodyStyle, dry: DrySpot[] = []): PlanetBody {
  const rnd = mulberry32(style.seed);
  const noise = createNoise3D(rnd);
  const biome = createNoise3D(mulberry32(style.seed * 7 + 3));
  const capInner = Math.cos(13 * DEG);
  const capOuter = Math.cos(27 * DEG);
  const bias = style.bias ?? 0;
  const dryFloor = style.liquid ? style.liquid.level + DRY_MARGIN : -Infinity;
  const spots = style.liquid ? dry.map((s) => ({ dir: s.dir.clone().normalize(), cin: Math.cos(s.inner), cout: Math.cos(s.outer) })) : [];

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
    n = n / norm + bias;
    // raise the ground under structures out of the liquid
    for (const s of spots) {
      const w = smoothstep(s.cout, s.cin, d.dot(s.dir));
      if (w > 0 && n < dryFloor) n = lerp(n, dryFloor, w);
    }
    // flatten the north pole so the landing pad sits on level ground
    return lerp(n, 0, smoothstep(capOuter, capInner, d.y));
  };

  const geometry = new IcosahedronGeometry(R, style.detail);
  const pos = geometry.attributes.position as BufferAttribute;
  const heights = new Float32Array(pos.count);
  const v = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const h = heightAt(v);
    heights[i] = h;
    v.multiplyScalar(R * (1 + style.amp * h));
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  const bands = style.bands.map((b) => ({ h: b.h, c: new Color(b.color), alt: b.alt ? new Color(b.alt) : null }));
  const cap = style.southCap ? { y: Math.sin(style.southCap.lat * DEG), c: new Color(style.southCap.color) } : null;
  const colors = new Float32Array(pos.count * 3);
  const c = new Color();
  const centre = new Vector3();
  for (let f = 0; f < pos.count; f += 3) {
    const h = (heights[f] + heights[f + 1] + heights[f + 2]) / 3;
    centre.set(0, 0, 0);
    for (let k = 0; k < 3; k++) centre.add(v.fromBufferAttribute(pos, f + k));
    centre.normalize();
    let bi = 0;
    for (let b = 0; b < bands.length; b++) if (h >= bands[b].h) bi = b;
    const band = bands[bi];
    const patch = biome(centre.x * 2.4, centre.y * 2.4, centre.z * 2.4);
    c.copy(band.alt && patch > 0.18 ? band.alt : band.c);
    if (cap && centre.y < cap.y + patch * 0.05) c.copy(cap.c);
    c.offsetHSL((rnd() - 0.5) * 0.012, 0, (rnd() - 0.5) * 0.05);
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
  const level = style.liquid?.level;
  const isSea = (dir: Vector3) => level !== undefined && heightAt(dir) < level + 0.04;

  return { geometry, heightAt, surfaceRadius, place, placeAt, isSea };
}
