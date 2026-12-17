import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  DoubleSide,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Shape,
  Vector2,
  Vector3,
} from 'three';
import { DOCK } from '../data/planets';
import { clamp, damp, forwardFromYaw } from '../lib/math';
import { ship, world } from '../state/runtime';
import { getState } from '../state/store';
import { FRAME_LIST, PAD_TOP } from '../systems/frames';
import { PRIORITY } from './priorities';
import { G, glow, makeGlow, noRaycast, std } from './kit';
import { FLAME_FRAG, FLAME_VERT, PARTICLE_FRAG, PARTICLE_VERT } from './shaders';

// ---------------------------------------------------------------------------
// Geometry (built once). The ship's nose points to -Z, +Y is up.

function fuselageGeometry() {
  // profile from tail (y = -1.25) to nose (y = 1.35), revolved around Y
  const pts = [
    [0.0, -1.25],
    [0.34, -1.22],
    [0.5, -1.05],
    [0.6, -0.7],
    [0.64, -0.25],
    [0.62, 0.2],
    [0.55, 0.62],
    [0.42, 0.98],
    [0.24, 1.24],
    [0.0, 1.36],
  ].map(([r, y]) => new Vector2(r, y));
  const g = new LatheGeometry(pts, 14);
  g.rotateX(-Math.PI / 2); // +Y (nose) → -Z
  g.scale(1, 0.82, 1); // slightly flattened
  g.computeVertexNormals();
  return g;
}

function wingGeometry() {
  const s = new Shape();
  s.moveTo(0, 0.55);
  s.lineTo(1.25, 0.05);
  s.quadraticCurveTo(1.55, -0.08, 1.5, -0.32);
  s.lineTo(1.32, -0.58);
  s.lineTo(0, -0.7);
  s.lineTo(0, 0.55);
  const g = new ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 6 });
  // shape is drawn in XY (x = span, y = chord, front = +y) → lay it flat:
  // rotateX(-90°) sends +y to -Z (towards the nose) and the extrusion depth to +Y
  g.rotateX(-Math.PI / 2);
  g.translate(0, -0.045, 0);
  return g;
}

function finGeometry() {
  const s = new Shape();
  s.moveTo(0, 0);
  s.lineTo(0.62, 0);
  s.quadraticCurveTo(0.7, 0.45, 0.95, 0.72);
  s.lineTo(0.7, 0.74);
  s.quadraticCurveTo(0.2, 0.4, 0, 0);
  const g = new ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: 6 });
  // x = chord (towards the tail = +Z), y = height; extrusion depth ends up along -X
  g.rotateY(-Math.PI / 2);
  g.translate(0.035, 0, 0);
  return g;
}

const GEO = {
  fuselage: fuselageGeometry(),
  wing: wingGeometry(),
  fin: finGeometry(),
  flame: (() => {
    const g = new ConeGeometry(0.2, 1, 12, 1, true);
    g.translate(0, 0.5, 0); // base at the origin, tip at +Y (uv.y: 0 base → 1 tip)
    g.rotateX(Math.PI / 2); // tip → +Z (behind the ship)
    return g;
  })(),
};

const MAT = {
  hull: std('#f2f4f8', { rough: 0.45, metal: 0.08 }),
  accent: std('#4d8bff', { rough: 0.5 }),
  trim: std('#8d95a3', { rough: 0.5, metal: 0.3 }),
  dark: std('#3b404c', { rough: 0.6, metal: 0.2 }),
  metal: std('#c3c8d1', { rough: 0.35, metal: 0.55 }),
  glass: new MeshStandardMaterial({
    color: '#a9c8ff',
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.55,
    emissive: new Color('#4d8bff'),
    emissiveIntensity: 0.18,
    flatShading: false,
    depthWrite: false,
  }),
  helmet: std('#ffffff', { rough: 0.35, smooth: true }),
  visor: std('#1a1f2b', { rough: 0.15, metal: 0.4, smooth: true }),
};

// ---------------------------------------------------------------------------

function Flame({ side }: { side: number }) {
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uCore: { value: new Color('#ffffff') },
          uEdge: { value: new Color('#8fb4ff') },
          uTip: { value: new Color('#4d6bff') },
          uIntensity: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: FLAME_VERT,
        fragmentShader: FLAME_FRAG,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        toneMapped: false,
      }),
    [],
  );
  const outer = useRef<Mesh>(null!);
  const inner = useRef<Mesh>(null!);
  const hot = useMemo(() => new Color('#ffd9b0'), []);
  const cool = useMemo(() => new Color('#8fb4ff'), []);
  useFrame((state) => {
    const e = ship.engine;
    const b = ship.boost;
    const flick = 1 + Math.sin(state.clock.elapsedTime * 38 + side * 2) * 0.06;
    const len = (0.25 + e * 1.25 + b * 1.6) * flick;
    const w = 0.7 + e * 0.45 + b * 0.25;
    outer.current.scale.set(w, w, len);
    inner.current.scale.set(w * 0.55, w * 0.55, len * 0.62);
    mat.uniforms.uIntensity.value = clamp(e * 1.1, 0, 1.2);
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    (mat.uniforms.uEdge.value as Color).copy(cool).lerp(hot, 0.15 * (1 - b));
    outer.current.visible = e > 0.02;
    inner.current.visible = e > 0.02;
  });
  return (
    <group position={[side * 0.52, -0.02, 1.28]}>
      <mesh ref={outer} geometry={GEO.flame} material={mat} raycast={noRaycast} renderOrder={2} />
      <mesh ref={inner} geometry={GEO.flame} material={mat} raycast={noRaycast} renderOrder={3} />
    </group>
  );
}

function Engine({ side }: { side: number }) {
  const ring = useMemo(() => makeGlow('#8fb4ff', 2.4, 1), []);
  const disc = useMemo(() => makeGlow('#e3ecff', 2.2, 1), []);
  useFrame(() => {
    const e = ship.engine;
    ring.opacity = 0.35 + 0.65 * clamp(e * 1.2, 0, 1);
    disc.opacity = 0.15 + 0.85 * clamp(e * 1.3, 0, 1);
  });
  return (
    <group>
      <group position={[side * 0.52, -0.02, 0.62]}>
        <mesh geometry={G.cyl12} material={MAT.dark} scale={[0.27, 1.25, 0.27]} rotation-x={Math.PI / 2} raycast={noRaycast} />
        <mesh geometry={G.cyl12} material={MAT.trim} scale={[0.3, 0.22, 0.3]} position-z={-0.35} rotation-x={Math.PI / 2} raycast={noRaycast} />
        <mesh geometry={G.torus} material={ring} scale={[0.25, 0.25, 0.6]} position-z={0.64} raycast={noRaycast} />
        <mesh geometry={G.cyl12} material={disc} scale={[0.19, 0.02, 0.19]} position-z={0.63} rotation-x={Math.PI / 2} raycast={noRaycast} />
      </group>
      <Flame side={side} />
    </group>
  );
}

/** One leg of the landing gear; rotates from folded (0) to deployed (1). */
function Leg({
  position,
  length,
  foldAxis,
  foldSign,
}: {
  position: [number, number, number];
  /** Leg length; foot bottom = top - length - 0.05 (must equal -GEAR_HEIGHT). */
  length: number;
  foldAxis: 'x' | 'z';
  foldSign: number;
}) {
  const ref = useRef<Group>(null!);
  useFrame(() => {
    const g = ship.gear;
    ref.current.rotation[foldAxis] = (1 - g) * foldSign * 1.45;
    ref.current.visible = g > 0.02;
    ref.current.scale.setScalar(0.4 + 0.6 * Math.min(1, g * 1.6));
  });
  return (
    <group position={position}>
      <group ref={ref}>
        <mesh geometry={G.cyl6} material={MAT.metal} scale={[0.05, length, 0.05]} position-y={-length / 2} raycast={noRaycast} />
        <mesh geometry={G.cyl8} material={MAT.dark} scale={[0.16, 0.05, 0.16]} position-y={-length - 0.025} raycast={noRaycast} />
        <mesh geometry={G.ico0} material={glow('#e3ecff', 2)} scale={0.045} position={[0, -length * 0.35, 0.05]} raycast={noRaycast} />
      </group>
    </group>
  );
}

function NavLight({ position, color, phase }: { position: [number, number, number]; color: string; phase: number }) {
  const mat = useMemo(() => makeGlow(color, 3, 1), [color]);
  useFrame(() => {
    const t = (world.time * 1.2 + phase) % 1;
    mat.opacity = t < 0.12 ? 1 : 0.35;
  });
  return <mesh geometry={G.ico0} material={mat} position={position} scale={0.075} raycast={noRaycast} />;
}

function Pilot() {
  const ref = useRef<Group>(null!);
  useFrame(() => {
    // the little pilot leans into turns and looks around when idle
    ref.current.rotation.z = -ship.bank * 0.5;
    ref.current.rotation.y = ship.speed < 1 ? Math.sin(world.anim * 0.7) * 0.5 : 0;
  });
  return (
    <group ref={ref} position={[0, 0.44, -0.32]}>
      <mesh geometry={G.sphere} material={MAT.helmet} scale={0.2} raycast={noRaycast} />
      <mesh geometry={G.sphere} material={MAT.visor} scale={[0.155, 0.11, 0.09]} position={[0, 0.01, -0.14]} raycast={noRaycast} />
      <mesh geometry={G.cyl6} material={MAT.trim} scale={[0.012, 0.1, 0.012]} position={[0.09, 0.2, 0]} raycast={noRaycast} />
      <mesh geometry={G.ico0} material={glow('#8fb4ff', 2.4)} scale={0.032} position={[0.09, 0.26, 0]} raycast={noRaycast} />
    </group>
  );
}

function ShipModel() {
  return (
    <group>
      {/* hull */}
      <mesh geometry={GEO.fuselage} material={MAT.hull} raycast={noRaycast} />
      {/* belly stripe + nose cap */}
      <mesh geometry={G.box} material={MAT.accent} scale={[0.12, 0.08, 1.7]} position={[0, 0.5, 0.15]} raycast={noRaycast} />
      <mesh geometry={G.sphere} material={MAT.accent} scale={[0.2, 0.17, 0.2]} position={[0, 0, -1.08]} raycast={noRaycast} />
      {/* glass canopy */}
      <mesh geometry={G.sphere} material={MAT.glass} scale={[0.4, 0.34, 0.62]} position={[0, 0.42, -0.3]} raycast={noRaycast} renderOrder={1} />
      <mesh geometry={G.torusThin} material={MAT.metal} scale={[0.4, 0.62, 0.5]} position={[0, 0.42, -0.3]} rotation-x={Math.PI / 2} raycast={noRaycast} />
      <Pilot />
      {/* wings */}
      <group position={[0.38, -0.12, 0.3]}>
        <mesh geometry={GEO.wing} material={MAT.hull} raycast={noRaycast} />
        <mesh geometry={G.box} material={MAT.accent} scale={[0.36, 0.13, 0.5]} position={[1.36, 0.05, 0.46]} raycast={noRaycast} />
      </group>
      <group position={[-0.38, -0.12, 0.3]} scale={[-1, 1, 1]}>
        <mesh geometry={GEO.wing} material={MAT.hull} raycast={noRaycast} />
        <mesh geometry={G.box} material={MAT.accent} scale={[0.36, 0.13, 0.5]} position={[1.36, 0.05, 0.46]} raycast={noRaycast} />
      </group>
      <NavLight position={[-1.9, -0.05, 0.72]} color="#ff5e5b" phase={0} />
      <NavLight position={[1.9, -0.05, 0.72]} color="#3ee6a0" phase={0.5} />
      {/* tail fin */}
      <group position={[0, 0.38, 0.35]}>
        <mesh geometry={GEO.fin} material={MAT.hull} raycast={noRaycast} />
        <mesh geometry={G.box} material={MAT.accent} scale={[0.1, 0.08, 0.32]} position={[0, 0.72, 0.8]} raycast={noRaycast} />
      </group>
      <NavLight position={[0, 1.16, 1.15]} color="#ffffff" phase={0.25} />
      {/* antenna */}
      <mesh geometry={G.cyl6} material={MAT.metal} scale={[0.018, 0.4, 0.018]} position={[0.22, 0.62, 0.35]} rotation-x={-0.4} raycast={noRaycast} />
      {/* engines */}
      <Engine side={-1} />
      <Engine side={1} />
      {/* landing gear */}
      <Leg position={[0, -0.4, -0.72]} length={0.45} foldAxis="x" foldSign={-1} />
      <Leg position={[-0.62, -0.3, 0.55]} length={0.55} foldAxis="z" foldSign={1} />
      <Leg position={[0.62, -0.3, 0.55]} length={0.55} foldAxis="z" foldSign={-1} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Exhaust particles (world space, so they trail behind when turning)

const MAX_P = 260;

function Exhaust({ shipRef }: { shipRef: RefObject<Group | null> }) {
  const { geo, mat, state } = useMemo(() => {
    const g = new BufferGeometry();
    const pos = new Float32Array(MAX_P * 3);
    const life = new Float32Array(MAX_P);
    const size = new Float32Array(MAX_P);
    g.setAttribute('position', new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage));
    g.setAttribute('aLife', new BufferAttribute(life, 1).setUsage(DynamicDrawUsage));
    g.setAttribute('aSize', new BufferAttribute(size, 1).setUsage(DynamicDrawUsage));
    const m = new ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uHot: { value: new Color('#ffffff') },
        uMid: { value: new Color('#a9c6ff') },
        uCool: { value: new Color('#5d78d6') },
      },
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const st = {
      vel: new Float32Array(MAX_P * 3),
      age: new Float32Array(MAX_P),
      ttl: new Float32Array(MAX_P).fill(1),
      next: 0,
      acc: 0,
    };
    return { geo: g, mat: m, state: st };
  }, []);
  const tmp = useMemo(() => new Vector3(), []);
  const back = useMemo(() => new Vector3(), []);
  const nozzle = useMemo(() => [new Vector3(-0.52, -0.02, 1.32), new Vector3(0.52, -0.02, 1.32)], []);
  const ptsRef = useRef<Points>(null!);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const pos = geo.attributes.position.array as Float32Array;
    const life = geo.attributes.aLife.array as Float32Array;
    const size = geo.attributes.aSize.array as Float32Array;
    const obj = shipRef.current;
    const e = ship.engine;
    const reduced = getState().reducedMotion;

    // emit
    const rate = e > 0.05 ? (40 + 120 * e + 160 * ship.boost) * (reduced ? 0.4 : 1) : 0;
    state.acc += rate * dt;
    if (obj) {
      forwardFromYaw(ship.yaw, back).negate();
      while (state.acc >= 1) {
        state.acc -= 1;
        for (const n of nozzle) {
          const i = state.next;
          state.next = (state.next + 1) % MAX_P;
          tmp.copy(n);
          tmp.z += Math.random() * 0.3;
          obj.localToWorld(tmp);
          pos[i * 3] = tmp.x + (Math.random() - 0.5) * 0.08;
          pos[i * 3 + 1] = tmp.y + (Math.random() - 0.5) * 0.08;
          pos[i * 3 + 2] = tmp.z + (Math.random() - 0.5) * 0.08;
          const sp = 3 + 7 * e + 8 * ship.boost;
          state.vel[i * 3] = ship.vel.x * 0.55 + back.x * sp + (Math.random() - 0.5) * 1.2;
          state.vel[i * 3 + 1] = ship.vel.y * 0.55 + (Math.random() - 0.5) * 1.2;
          state.vel[i * 3 + 2] = ship.vel.z * 0.55 + back.z * sp + (Math.random() - 0.5) * 1.2;
          state.age[i] = 0;
          state.ttl[i] = 0.35 + Math.random() * 0.35 + ship.boost * 0.25;
          size[i] = 0.09 + Math.random() * 0.08 + ship.boost * 0.06;
        }
      }
    }

    // integrate
    const drag = Math.exp(-2.2 * dt);
    for (let i = 0; i < MAX_P; i++) {
      if (life[i] <= 0 && state.age[i] >= state.ttl[i]) continue;
      state.age[i] += dt;
      const l = 1 - state.age[i] / state.ttl[i];
      life[i] = l > 0 ? l : 0;
      if (l <= 0) continue;
      state.vel[i * 3] *= drag;
      state.vel[i * 3 + 1] *= drag;
      state.vel[i * 3 + 2] *= drag;
      pos[i * 3] += state.vel[i * 3] * dt;
      pos[i * 3 + 1] += state.vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += state.vel[i * 3 + 2] * dt;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aLife.needsUpdate = true;
    geo.attributes.aSize.needsUpdate = true;
  });

  return <points ref={ptsRef} geometry={geo} material={mat} frustumCulled={false} raycast={noRaycast} />;
}

// ---------------------------------------------------------------------------
// Camera-facing ribbon trails from the wing tips

const TRAIL_N = 34;
/** World length of a wing-tip streak. */
const TRAIL_LEN = 6;

function WingTrails({ shipRef }: { shipRef: RefObject<Group | null> }) {
  const { geo, mat, hist } = useMemo(() => {
    const g = new BufferGeometry();
    const verts = TRAIL_N * 2 * 2; // 2 trails × N points × 2 sides
    g.setAttribute('position', new BufferAttribute(new Float32Array(verts * 3), 3).setUsage(DynamicDrawUsage));
    const alpha = new Float32Array(verts * 4);
    g.setAttribute('color', new BufferAttribute(alpha, 4).setUsage(DynamicDrawUsage));
    const idx: number[] = [];
    for (let t = 0; t < 2; t++) {
      const o = t * TRAIL_N * 2;
      for (let i = 0; i < TRAIL_N - 1; i++) {
        const a = o + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    g.setIndex(idx);
    const m = new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      toneMapped: false,
    });
    const h = [Array.from({ length: TRAIL_N }, () => new Vector3()), Array.from({ length: TRAIL_N }, () => new Vector3())];
    return { geo: g, mat: m, hist: h };
  }, []);
  const tips = useMemo(() => [new Vector3(-1.9, -0.05, 0.75), new Vector3(1.9, -0.05, 0.75)], []);
  const tmp = useMemo(() => new Vector3(), []);
  const side = useMemo(() => new Vector3(), []);
  const toCam = useMemo(() => new Vector3(), []);
  const colA = useMemo(() => new Color('#cfdcff'), []);
  const colB = useMemo(() => new Color('#cfdcff'), []);
  const strength = useRef(0);
  const primed = useRef(false);
  const sample = useRef(0);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const obj = shipRef.current;
    if (!obj) return;
    const target = clamp((ship.speed - 10) / 24, 0, 1) * (0.55 + 0.45 * ship.boost);
    strength.current = damp(strength.current, target, 3, dt);
    const pos = geo.attributes.position.array as Float32Array;
    const col = geo.attributes.color.array as Float32Array;

    for (let t = 0; t < 2; t++) {
      tmp.copy(tips[t]);
      obj.localToWorld(tmp);
      const h = hist[t];
      if (!primed.current) h.forEach((p) => p.copy(tmp));
      h[0].copy(tmp);
    }
    primed.current = true;
    sample.current += dt;
    if (sample.current > 1 / 45) {
      sample.current = 0;
      for (const h of hist) {
        for (let i = TRAIL_N - 1; i > 0; i--) h[i].copy(h[i - 1]);
      }
    }

    const camPos = state.camera.position;
    for (let t = 0; t < 2; t++) {
      const h = hist[t];
      const c = t === 0 ? colA : colB;
      let along = 0;
      for (let i = 0; i < TRAIL_N; i++) {
        const p = h[i];
        const q = h[Math.min(TRAIL_N - 1, i + 1)];
        const r = h[Math.max(0, i - 1)];
        if (i > 0) along += p.distanceTo(h[i - 1]);
        // A short streak of fixed length: long trails reach back past the chase
        // camera and fill the screen with bands at speed.
        const k = clamp(along / TRAIL_LEN, 0, 1);
        side.subVectors(r, q);
        toCam.subVectors(camPos, p);
        side.cross(toCam).normalize();
        const w = 0.06 * (1 - k) + 0.005;
        side.multiplyScalar(w);
        const vi = (t * TRAIL_N + i) * 2;
        pos[vi * 3] = p.x + side.x;
        pos[vi * 3 + 1] = p.y + side.y;
        pos[vi * 3 + 2] = p.z + side.z;
        pos[vi * 3 + 3] = p.x - side.x;
        pos[vi * 3 + 4] = p.y - side.y;
        pos[vi * 3 + 5] = p.z - side.z;
        const a = strength.current * (1 - k) ** 1.6 * 0.85;
        for (let s = 0; s < 2; s++) {
          const ci = (vi + s) * 4;
          col[ci] = c.r;
          col[ci + 1] = c.g;
          col[ci + 2] = c.b;
          col[ci + 3] = a;
        }
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  });

  return <mesh geometry={geo} material={mat} frustumCulled={false} raycast={noRaycast} />;
}

// ---------------------------------------------------------------------------
// Blob shadow on landing pads and the dock

function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}
const shadowMat = new MeshBasicMaterial({ color: '#04050a', map: radialTexture(), transparent: true, opacity: 0, depthWrite: false });
const shadowGeo = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

function BlobShadow() {
  const ref = useRef<Mesh>(null!);
  useFrame(() => {
    let ground: number | null = null;
    const p = ship.pos;
    const dockH = Math.hypot(p.x - DOCK.position[0], p.z - DOCK.position[2]);
    if (dockH < DOCK.radius + 0.5 && p.y > DOCK.position[1] - 0.5) ground = DOCK.position[1];
    for (const f of FRAME_LIST) {
      const h = Math.hypot(p.x - f.center.x, p.z - f.center.z);
      if (h < 1.9 && p.y > f.center.y + f.R) ground = f.center.y + f.R + PAD_TOP;
    }
    if (ground === null) {
      ref.current.visible = false;
      return;
    }
    const height = p.y - ground;
    const k = clamp(1 - height / 7, 0, 1);
    ref.current.visible = k > 0.01;
    ref.current.position.set(p.x, ground + 0.04, p.z);
    ref.current.rotation.y = ship.yaw;
    const s = 1 + (1 - k) * 0.8;
    ref.current.scale.set(3.4 * s, 1, 2.9 * s);
    shadowMat.opacity = 0.5 * k;
  });
  return <mesh ref={ref} geometry={shadowGeo} material={shadowMat} raycast={noRaycast} renderOrder={1} />;
}

// ---------------------------------------------------------------------------

export function Spaceship() {
  const root = useRef<Group>(null!);
  const body = useRef<Group>(null!);

  useFrame(() => {
    const bob = Math.sin(world.time * 2.1) * 0.12 * ship.hover * (getState().reducedMotion ? 0.3 : 1);
    root.current.position.set(ship.pos.x, ship.pos.y + bob, ship.pos.z);
    root.current.rotation.set(ship.pitch, ship.yaw, ship.bank, 'YXZ');
    const sq = ship.squash;
    body.current.scale.set(1 + (1 - sq) * 0.6, sq, 1 + (1 - sq) * 0.6);
    root.current.updateMatrixWorld();
  }, PRIORITY.shipPose);

  return (
    <>
      <group ref={root}>
        <group ref={body}>
          <ShipModel />
        </group>
      </group>
      <Exhaust shipRef={root} />
      <WingTrails shipRef={root} />
      <BlobShadow />
    </>
  );
}
