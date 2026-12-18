import { useFrame, useThree, type ThreeElements } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  Path,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  TetrahedronGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lerp, mulberry32, TAU } from '../lib/math';
import { world } from '../state/runtime';

/** Shared unit geometries — scale them with the `scale` prop. */
export const G = {
  box: new BoxGeometry(1, 1, 1),
  hex: new CylinderGeometry(1, 1, 1, 6),
  cyl6: new CylinderGeometry(1, 1, 1, 6),
  cyl8: new CylinderGeometry(1, 1, 1, 8),
  cyl12: new CylinderGeometry(1, 1, 1, 12),
  cone4: new ConeGeometry(1, 1, 4),
  cone6: new ConeGeometry(1, 1, 6),
  cone8: new ConeGeometry(1, 1, 8),
  ico0: new IcosahedronGeometry(1, 0),
  ico1: new IcosahedronGeometry(1, 1),
  oct: new OctahedronGeometry(1, 0),
  tet: new TetrahedronGeometry(1, 0),
  dodeca: new DodecahedronGeometry(1, 0),
  torus: new TorusGeometry(1, 0.07, 6, 40),
  torusThin: new TorusGeometry(1, 0.03, 4, 64),
  sphere: new SphereGeometry(1, 14, 10),
  sphereHi: new SphereGeometry(1, 48, 32),
};

const stdCache = new Map<string, MeshStandardMaterial>();
/** Flat-shaded, slightly rough material (the low-poly look). */
export function std(
  color: string,
  o: { rough?: number; metal?: number; emissive?: string; ei?: number; opacity?: number; smooth?: boolean } = {},
) {
  const key = `${color}|${o.rough ?? ''}|${o.metal ?? ''}|${o.emissive ?? ''}|${o.ei ?? ''}|${o.opacity ?? ''}|${o.smooth ?? ''}`;
  let m = stdCache.get(key);
  if (!m) {
    m = new MeshStandardMaterial({
      color,
      roughness: o.rough ?? 0.82,
      metalness: o.metal ?? 0.05,
      flatShading: !o.smooth,
      emissive: o.emissive ? new Color(o.emissive) : new Color(0x000000),
      emissiveIntensity: o.ei ?? 1,
      transparent: o.opacity !== undefined,
      opacity: o.opacity ?? 1,
    });
    stdCache.set(key, m);
  }
  return m;
}

const glowCache = new Map<string, MeshBasicMaterial>();
/** Unlit HDR color: values above 1 feed the bloom pass. */
export function glow(color: string, intensity = 2.2, o: { opacity?: number; additive?: boolean } = {}) {
  const key = `${color}|${intensity}|${o.opacity ?? ''}|${o.additive ?? ''}`;
  let m = glowCache.get(key);
  if (!m) {
    m = new MeshBasicMaterial({
      color: new Color(color).multiplyScalar(intensity),
      toneMapped: false,
      transparent: o.opacity !== undefined || !!o.additive,
      opacity: o.opacity ?? 1,
      depthWrite: !o.additive,
    });
    if (o.additive) m.blending = AdditiveBlending;
    glowCache.set(key, m);
  }
  return m;
}

/** Per-instance glow (each mesh can animate its own opacity). */
export function makeGlow(color: string, intensity = 2.2, opacity = 1) {
  return new MeshBasicMaterial({
    color: new Color(color).multiplyScalar(intensity),
    toneMapped: false,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

export const noRaycast = () => null;

// ---------------------------------------------------------------------------
// Procedural shapes

export function gearGeometry(teeth = 10, outer = 1, inner = 0.8, hole = 0.32, depth = 0.28) {
  const shape = new Shape();
  const steps = teeth * 4;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU;
    const phase = i % 4;
    const r = phase === 1 || phase === 2 ? outer : inner;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const h = new Path();
  h.absarc(0, 0, hole, 0, TAU, true);
  shape.holes.push(h);
  const g = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 1,
    curveSegments: 8,
  });
  g.center();
  return g;
}

/** A puffy low-poly cloud made of merged icospheres. */
export function cloudGeometry(seed: number, puffs = 5) {
  const rnd = mulberry32(seed);
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < puffs; i++) {
    const g = new IcosahedronGeometry(1, 1);
    const s = 0.55 + rnd() * 0.5;
    g.scale(s, s * 0.82, s);
    g.translate((i - (puffs - 1) / 2) * 0.72 + (rnd() - 0.5) * 0.2, (rnd() - 0.3) * 0.3, (rnd() - 0.5) * 0.5);
    parts.push(g);
  }
  const merged = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/** Parabolic dish (opening upwards). */
export function dishGeometry(radius = 1, depth = 0.35, segments = 14) {
  const pts: Vector2[] = [];
  for (let i = 0; i <= 6; i++) {
    const r = (i / 6) * radius;
    pts.push(new Vector2(r, (r * r * depth) / (radius * radius)));
  }
  for (let i = 6; i >= 0; i--) {
    const r = (i / 6) * radius * 0.96;
    pts.push(new Vector2(r, (r * r * depth) / (radius * radius) + 0.05));
  }
  return new LatheGeometry(pts, segments);
}

/** Jittered icosahedron rock; jitter depends on position so shared vertices stay welded. */
export function rockGeometry(seed: number, detail = 0, amount = 0.22) {
  const g = new IcosahedronGeometry(1, detail);
  const pos = g.attributes.position;
  const hash = (x: number, y: number, z: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 13.13) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = 1 + (hash(Math.round(x * 1000), Math.round(y * 1000), Math.round(z * 1000)) - 0.5) * 2 * amount;
    pos.setXYZ(i, x * k, y * k * 0.85, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** Thin quad strip along a polyline (used for glowing pipes / data links). */
export function tubeFromPoints(points: { x: number; y: number; z: number }[], radius = 0.05, sides = 5) {
  const positions: number[] = [];
  const idx: number[] = [];
  const n = points.length;
  const t = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(n - 1, i + 1)];
    t[0] = b.x - a.x;
    t[1] = b.y - a.y;
    t[2] = b.z - a.z;
    const tl = Math.hypot(t[0], t[1], t[2]) || 1;
    t[0] /= tl;
    t[1] /= tl;
    t[2] /= tl;
    // any perpendicular frame
    let ux = 0;
    let uy = 1;
    let uz = 0;
    if (Math.abs(t[1]) > 0.9) {
      ux = 1;
      uy = 0;
    }
    let px = t[1] * uz - t[2] * uy;
    let py = t[2] * ux - t[0] * uz;
    let pz = t[0] * uy - t[1] * ux;
    const pl = Math.hypot(px, py, pz) || 1;
    px /= pl;
    py /= pl;
    pz /= pl;
    const qx = t[1] * pz - t[2] * py;
    const qy = t[2] * px - t[0] * pz;
    const qz = t[0] * py - t[1] * px;
    for (let s = 0; s < sides; s++) {
      const ang = (s / sides) * TAU;
      const c = Math.cos(ang) * radius;
      const si = Math.sin(ang) * radius;
      positions.push(points[i].x + px * c + qx * si, points[i].y + py * c + qy * si, points[i].z + pz * c + qz * si);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let s = 0; s < sides; s++) {
      const a = i * sides + s;
      const b = i * sides + ((s + 1) % sides);
      const c = (i + 1) * sides + s;
      const d = (i + 1) * sides + ((s + 1) % sides);
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// Animation wrappers (respect reduced motion through world.anim / world.motion)

type GroupProps = ThreeElements['group'];

export function Spin({ speed = 0.5, axis = 'y', children, ...props }: GroupProps & { speed?: number; axis?: 'x' | 'y' | 'z' }) {
  const ref = useRef<Group>(null!);
  useFrame((_, dt) => {
    ref.current.rotation[axis] += speed * Math.min(dt, 0.05) * world.motion;
  });
  return (
    <group ref={ref} {...props}>
      {children}
    </group>
  );
}

export function Bob({
  amp = 0.2,
  speed = 1,
  phase = 0,
  children,
  ...props
}: GroupProps & { amp?: number; speed?: number; phase?: number }) {
  const ref = useRef<Group>(null!);
  useFrame(() => {
    ref.current.position.y = Math.sin(world.anim * speed + phase) * amp;
  });
  return (
    <group {...props}>
      <group ref={ref}>{children}</group>
    </group>
  );
}

/** Children orbit around the local Y axis of a (tilted) plane. */
export function Orbit({
  radius,
  speed = 0.2,
  tilt = 0,
  tiltZ = 0,
  phase = 0,
  children,
}: {
  radius: number;
  speed?: number;
  tilt?: number;
  tiltZ?: number;
  phase?: number;
  children: ReactNode;
}) {
  const ref = useRef<Group>(null!);
  useFrame(() => {
    ref.current.rotation.y = phase + world.anim * speed;
  });
  return (
    <group rotation={[tilt, 0, tiltZ]}>
      <group ref={ref}>
        <group position={[radius, 0, 0]}>{children}</group>
      </group>
    </group>
  );
}

/** Blinking emissive dot. */
export function Blink({
  color,
  speed = 2,
  phase = 0,
  size = 0.08,
  intensity = 3,
  ...props
}: GroupProps & { color: string; speed?: number; phase?: number; size?: number; intensity?: number }) {
  const mat = useMemo(() => makeGlow(color, intensity, 1), [color, intensity]);
  useFrame(() => {
    const v = 0.5 + 0.5 * Math.sin(world.time * speed + phase);
    mat.opacity = 0.2 + 0.8 * v * v;
  });
  return (
    <group {...props}>
      <mesh geometry={G.ico0} material={mat} scale={size} raycast={noRaycast} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Motes: drifting points of light (embers, snow, sand, sparkles)

const MOTE_VERT = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform float uTravel;
uniform float uWobble;
uniform float uTwinkle;
attribute vec4 aSeed;
varying float vAlpha;
void main() {
  // each mote lives from 0 to 1, then starts again; travelling ones move along
  // the line from the group origin, fading in and out on the way
  float life = fract(aSeed.x + uTime * aSeed.y);
  vec3 p = position;
  float fade = 1.0;
  if (uTravel != 0.0) {
    p += position / max(length(position), 1e-4) * (uTravel * life);
    fade = sin(3.14159 * life);
  }
  p += uWobble * vec3(sin(uTime * 0.9 + aSeed.z * 40.0), cos(uTime * 0.7 + aSeed.w * 40.0), sin(uTime * 0.8 + aSeed.x * 40.0));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.6 + 0.8 * aSeed.w) * 25.0 / max(-mv.z, 0.1);
  vAlpha = fade * (1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * 2.6 + aSeed.z * 60.0)));
}
`;

// The falloff stays finite everywhere: an infinite alpha at the centre of a
// point (as in drei's Sparkles) becomes a NaN that the bloom pass spreads over
// the whole frame, which then flashes blank.
const MOTE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
void main() {
  float a = 1.0 - smoothstep(0.0, 1.0, length(gl_PointCoord - 0.5) * 2.0);
  gl_FragColor = vec4(uColor, a * a * vAlpha * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * Drifting points of light, additively blended. They fill a box centred on
 * the group (`box`) or a spherical shell round it (`shell`, optionally only
 * in the directions `where` accepts), wobble a little, twinkle, and with
 * `travel` rise (> 0) or fall (< 0) along the line from the centre. Motion
 * follows world.anim, so reduced motion slows it down.
 */
export function Motes({
  count,
  color,
  size = 3,
  speed = 0.1,
  travel = 0,
  wobble = 0.15,
  twinkle = 0.5,
  opacity = 1,
  intensity = 1,
  shell,
  box,
  where,
  seed = 1,
  ...props
}: GroupProps & {
  count: number;
  color: string;
  /** Point size, in the units of drei's Sparkles. */
  size?: number;
  /** Lives per second (each mote varies around it). */
  speed?: number;
  /** Distance travelled outwards (or inwards when negative) over a life. */
  travel?: number;
  wobble?: number;
  /** 0 = steady, 1 = fully twinkling. */
  twinkle?: number;
  opacity?: number;
  /** Colour multiplier: above 1 the bloom picks the motes up. */
  intensity?: number;
  shell?: [number, number];
  box?: [number, number, number];
  where?: (dir: Vector3) => boolean;
  seed?: number;
}) {
  const dpr = useThree((s) => s.viewport.dpr);
  // keyed by value, so inline arrays do not rebuild the geometry on every render
  const boxKey = box?.join(',');
  const shellKey = shell?.join(',');
  const geometry = useMemo(() => {
    const rnd = mulberry32(seed);
    const pos = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    const v = new Vector3();
    for (let i = 0; i < count; i++) {
      if (box) {
        v.set((rnd() - 0.5) * box[0], (rnd() - 0.5) * box[1], (rnd() - 0.5) * box[2]);
      } else {
        const [r0, r1] = shell ?? [1, 1];
        let guard = 0;
        do v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
        while ((v.lengthSq() > 1 || v.lengthSq() < 1e-3 || (where && !where(v.clone().normalize()))) && guard++ < 400);
        v.normalize().multiplyScalar(lerp(r0, r1, rnd()));
      }
      pos.set([v.x, v.y, v.z], i * 3);
      seeds.set([rnd(), speed * (0.6 + rnd() * 0.8), rnd(), rnd()], i * 4);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new Float32BufferAttribute(seeds, 4));
    return g;
  }, [count, seed, speed, boxKey, shellKey, where]); // eslint-disable-line react-hooks/exhaustive-deps
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: size },
          uTravel: { value: travel },
          uWobble: { value: wobble },
          uTwinkle: { value: twinkle },
          uColor: { value: new Color(color).multiplyScalar(intensity) },
          uOpacity: { value: opacity },
        },
        vertexShader: MOTE_VERT,
        fragmentShader: MOTE_FRAG,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
    [size, travel, wobble, twinkle, color, intensity, opacity],
  );
  useFrame(() => {
    material.uniforms.uTime.value = world.anim;
    material.uniforms.uSize.value = size * dpr;
  });
  return (
    <group {...props}>
      <points geometry={geometry} material={material} frustumCulled={false} raycast={noRaycast} />
    </group>
  );
}

export function disposeMaterial(m: Material | Material[]) {
  if (Array.isArray(m)) m.forEach((x) => x.dispose());
  else m.dispose();
}
