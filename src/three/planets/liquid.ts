import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, MeshStandardMaterial, Sphere, Vector3 } from 'three';
import type { PlanetBodyStyle, PlanetLiquid } from '../../data/planets';
import { clamp, DEG } from '../../lib/math';
import { NOISE } from '../shaders';
import type { PlanetBody } from './body';

/**
 * The liquid of a planet: a sphere at its level, cut down to the faces that
 * can be seen above the sea floor, and shaded in the low-poly style of the
 * terrain. Each face has one colour that changes with time (by kind: swell
 * and foam along the shore, flowing heat, energy ripples or drifting glints);
 * the vertices rise and fall a little, so the shoreline laps at the beaches;
 * and each face's normal is tilted by a moving noise, so light glints on the
 * facets as the waves pass.
 *
 * Everything moves with `uTime` (world.anim, slowed down by reduced motion).
 * The liquid is opaque: its colour darkens with the depth of the ground under
 * it, which is measured once here.
 */

/** Ground this far under the surface (noise units) shows the deepest colour. */
const DEPTH_RANGE = 0.32;
/** A face is on the shore once one of its corners comes this close to the level (noise units). */
const SHORE_BAND = 0.05;
/** Faces whose ground is higher than this above the level are dry land: left out. */
const DRY_MARGIN = 0.14;

interface KindLook {
  /** Swell amplitude, as a fraction of the planet radius. */
  wave: number;
  /** Strength of the moving facet tilt. */
  tilt: number;
  rough: number;
  /** Emissive strength (HDR, so the bloom picks it up). */
  glow: number;
}

const KINDS: Record<PlanetLiquid['kind'], KindLook & { index: number }> = {
  water: { index: 0, wave: 0.0035, tilt: 0.18, rough: 0.42, glow: 0 },
  lava: { index: 1, wave: 0.0015, tilt: 0.12, rough: 0.78, glow: 1.7 },
  energy: { index: 2, wave: 0.002, tilt: 0.14, rough: 0.45, glow: 1.25 },
  ice: { index: 3, wave: 0, tilt: 0.1, rough: 0.22, glow: 0 },
};

const VERT_HEAD = /* glsl */ `
#include <common>
${NOISE}
attribute vec3 aCenter;
attribute float aDepth;
attribute float aShore;
uniform float uTime;
uniform float uFlow;
uniform float uWave;
uniform float uTilt;
uniform float uGlow;
uniform float uCapY;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uAccent;
uniform vec3 uCap;
varying vec3 vLiq;
varying vec3 vGlow;
varying vec3 vTilt;
`;

const VERT_BODY = /* glsl */ `
#include <begin_vertex>
{
  vec3 dir = normalize(position);
  // the face's centre: every value below is the same on the three corners of a face
  vec3 cdir = normalize(aCenter);
  float t = uTime;
  // still water round the landing pad, frozen under the polar ice
  float frozen = 1.0 - smoothstep(uCapY - 0.03, uCapY + 0.03, cdir.y);
  float calmV = (1.0 - smoothstep(0.78, 0.9, dir.y)) * smoothstep(uCapY - 0.03, uCapY + 0.03, dir.y);
  float calmF = (1.0 - smoothstep(0.78, 0.9, cdir.y)) * (1.0 - frozen);

  float swell = sin(dot(dir, vec3(4.1, 1.3, 2.9)) * 2.0 + t * 0.9) * 0.45
              + snoise(dir * 3.2 + vec3(t * 0.22, -t * 0.17, t * 0.19)) * 0.55;
  transformed += dir * (swell * uWave * calmV);

  float state = snoise(cdir * 5.0 + vec3(t * 0.31, t * 0.23, -t * 0.27) * uFlow);
  vec3 q = cdir * 6.5 + vec3(0.0, t * 0.45, 0.0) * uFlow;
  vec3 tv = vec3(snoise(q), snoise(q + vec3(19.1, 7.3, 3.7)), snoise(q + vec3(5.9, 31.7, 11.3)));
  tv -= cdir * dot(tv, cdir);
  vTilt = normalMatrix * (tv * (uTilt * calmF));

  float depth = aDepth;
  float shore = aShore;
#if LIQUID == 0
  // water: shallow to deep, foam that comes and goes along the shore, swell in the shading
  vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 1.0, depth));
  col *= 0.94 + 0.1 * state;
  float foam = shore * (0.5 + 0.5 * sin(t * 1.4 + state * 2.5 + cdir.x * 9.0));
  col = mix(col, uAccent, foam * 0.75);
  vLiq = mix(col, uCap, frozen);
  vGlow = vec3(0.0);
#elif LIQUID == 1
  // lava: a cooled crust over slowly flowing heat, cooler at the edges
  float flow = snoise(cdir * 2.4 + vec3(t * 0.05, -t * 0.07, t * 0.04)) * 0.65 + state * 0.35;
  float heat = smoothstep(-0.45, 0.75, flow) * (0.35 + 0.65 * smoothstep(0.0, 0.3, depth)) * (1.0 - 0.6 * shore);
  vec3 hot = mix(uShallow, uAccent, heat * heat);
  vLiq = mix(uDeep, hot * 0.35, heat);
  vGlow = hot * heat * uGlow;
#elif LIQUID == 2
  // energy: ripples of light running from the shore to the middle of each pool
  float ripple = 0.5 + 0.5 * sin(t * 1.7 - depth * 9.0 + state * 1.5);
  vec3 c = mix(uShallow, uAccent, smoothstep(-0.1, 0.9, state));
  vLiq = mix(uDeep, c * 0.45, 0.5);
  vGlow = (c * mix(0.25, 1.0, ripple * ripple) + uAccent * shore * 0.5) * uGlow;
#else
  // ice: pale over the shallows, bluer over deep water, with drifting glints
  vec3 col = mix(mix(uShallow, uDeep, smoothstep(0.0, 1.0, depth)), uAccent, shore * 0.55);
  float glint = pow(max(0.0, snoise(cdir * 11.0 + vec3(0.0, t * 0.35, t * 0.2))), 6.0);
  vLiq = mix(col, uAccent, clamp(glint * 1.8, 0.0, 1.0));
  vGlow = uAccent * glint * 0.8;
#endif
}
`;

const FRAG_HEAD = /* glsl */ `
#include <common>
varying vec3 vLiq;
varying vec3 vGlow;
varying vec3 vTilt;
`;

export interface Liquid {
  geometry: BufferGeometry;
  material: MeshStandardMaterial;
  /** Set to world.anim every frame. */
  time: { value: number };
}

export function buildLiquid(R: number, style: PlanetBodyStyle, body: PlanetBody): Liquid | null {
  const liq = style.liquid;
  if (!liq) return null;
  const look = KINDS[liq.kind];
  const rw = R * (1 + style.amp * liq.level);

  const src = new IcosahedronGeometry(1, 8);
  const sp = src.attributes.position;
  const positions: number[] = [];
  const normals: number[] = [];
  const centers: number[] = [];
  const depths: number[] = [];
  const shores: number[] = [];
  const d = [new Vector3(), new Vector3(), new Vector3()];
  const c = new Vector3();
  for (let f = 0; f < sp.count; f += 3) {
    let low = Infinity;
    let high = -Infinity;
    for (let k = 0; k < 3; k++) {
      d[k].fromBufferAttribute(sp, f + k).normalize();
      const h = body.heightAt(d[k]);
      low = Math.min(low, h);
      high = Math.max(high, h);
    }
    c.copy(d[0]).add(d[1]).add(d[2]).normalize();
    const hc = body.heightAt(c);
    if (Math.min(low, hc) > liq.level + DRY_MARGIN) continue;
    const depth = clamp((liq.level - hc) / DEPTH_RANGE, 0, 1);
    const shore = clamp((high - (liq.level - SHORE_BAND)) / SHORE_BAND, 0, 1);
    for (let k = 0; k < 3; k++) {
      positions.push(d[k].x * rw, d[k].y * rw, d[k].z * rw);
      normals.push(d[k].x, d[k].y, d[k].z);
      centers.push(c.x, c.y, c.z);
      depths.push(depth);
      shores.push(shore);
    }
  }
  src.dispose();

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('aCenter', new Float32BufferAttribute(centers, 3));
  geometry.setAttribute('aDepth', new Float32BufferAttribute(depths, 1));
  geometry.setAttribute('aShore', new Float32BufferAttribute(shores, 1));
  geometry.boundingSphere = new Sphere(new Vector3(), rw * (1 + look.wave * 2));

  const time = { value: 0 };
  const uniforms = {
    uTime: time,
    uFlow: { value: liq.kind === 'ice' ? 0 : 1 },
    uWave: { value: look.wave * R },
    uTilt: { value: look.tilt },
    uGlow: { value: look.glow },
    uCapY: { value: style.southCap ? Math.sin(style.southCap.lat * DEG) : -2 },
    uShallow: { value: new Color(liq.shallow) },
    uDeep: { value: new Color(liq.deep) },
    uAccent: { value: new Color(liq.accent) },
    uCap: { value: new Color(style.southCap?.color ?? '#ffffff') },
  };
  const material = new MeshStandardMaterial({ flatShading: true, roughness: look.rough, metalness: 0 });
  material.defines = { ...material.defines, LIQUID: look.index };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <begin_vertex>', VERT_BODY);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', FRAG_HEAD)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vLiq;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(normal + vTilt);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;');
  };
  material.customProgramCacheKey = () => 'planet-liquid';
  return { geometry, material, time };
}
