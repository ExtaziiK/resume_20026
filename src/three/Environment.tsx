import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineLoop,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from 'three';
import { DOCK, PLANETS } from '../data/planets';
import { clamp, DEG, mulberry32, TAU } from '../lib/math';
import { nav, ship, world } from '../state/runtime';
import { getState } from '../state/store';
import { BELT, BELT_SPEED, FIELD, type Rock } from '../systems/asteroids';
import { Blink, Bob, G, glow, makeGlow, noRaycast, rockGeometry, Spin, std } from './kit';
import { DUST_FRAG, DUST_VERT } from './shaders';

// ---------------------------------------------------------------------------

export function Lights() {
  return (
    <>
      <hemisphereLight args={['#d7e4ff', '#6a4fb0', 1.9]} />
      <ambientLight color="#8d86ff" intensity={0.5} />
      <directionalLight position={[80, 140, 60]} intensity={1.1} color="#fff6ee" />
    </>
  );
}

// ---------------------------------------------------------------------------
// Asteroids: an inner belt around the core (solid) and a sparse field above/below.

const ROCK_GEOS = [rockGeometry(11, 0, 0.28), rockGeometry(23, 0, 0.22), rockGeometry(37, 1, 0.18)];
const rockMat = std('#ffffff', { rough: 0.92 });

function RockSet({ rocks, spin }: { rocks: Rock[]; spin: number }) {
  const groups = useMemo(() => ROCK_GEOS.map((_, gi) => rocks.filter((_, i) => i % ROCK_GEOS.length === gi)), [rocks]);
  const refs = useRef<(InstancedMesh | null)[]>([]);
  const m = useMemo(() => new Matrix4(), []);
  const q = useMemo(() => new Quaternion(), []);
  const e = useMemo(() => new Euler(), []);
  const p = useMemo(() => new Vector3(), []);
  const sc = useMemo(() => new Vector3(), []);

  useLayoutEffect(() => {
    const c = new Color();
    groups.forEach((list, gi) => {
      const mesh = refs.current[gi];
      if (!mesh) return;
      list.forEach((r, i) => mesh.setColorAt(i, c.set(r.color)));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [groups]);

  useFrame(() => {
    const t = world.anim * spin;
    groups.forEach((list, gi) => {
      const mesh = refs.current[gi];
      if (!mesh) return;
      list.forEach((r, i) => {
        e.set(r.rx + t * r.spin, r.ry + t * r.spin * 0.7, r.rz);
        q.setFromEuler(e);
        p.set(r.x, r.y, r.z);
        sc.set(r.s, r.s * 0.86, r.s * 1.05);
        m.compose(p, q, sc);
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  });

  return (
    <>
      {groups.map((list, gi) => (
        <instancedMesh
          key={gi}
          ref={(el) => {
            refs.current[gi] = el;
          }}
          args={[ROCK_GEOS[gi], rockMat, list.length]}
          frustumCulled={false}
          raycast={noRaycast}
        />
      ))}
    </>
  );
}

export function Asteroids() {
  const belt = useRef<Group>(null!);
  useFrame(() => {
    // must match the physics (systems/flight.ts) which rotates the belt by world.time
    belt.current.rotation.y = world.time * BELT_SPEED;
  });
  return (
    <>
      <group ref={belt}>
        <RockSet rocks={BELT} spin={1} />
      </group>
      <RockSet rocks={FIELD} spin={0.6} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Faint orbit rings: the galaxy reads like a friendly solar-system diagram.

export function OrbitRings() {
  const rings = useMemo(() => {
    const seen = new Set<string>();
    const out: { radius: number; y: number; color: string }[] = [];
    for (const p of PLANETS) {
      const key = `${p.orbit.radius}|${p.orbit.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ radius: p.orbit.radius, y: p.orbit.y, color: p.color });
    }
    return out;
  }, []);
  const objects = useMemo(
    () =>
      rings.map((r) => {
        const pts: number[] = [];
        const n = 160;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          pts.push(Math.cos(a) * r.radius, r.y, Math.sin(a) * r.radius);
        }
        const g = new BufferGeometry();
        g.setAttribute('position', new Float32BufferAttribute(pts, 3));
        const m = new LineBasicMaterial({
          color: new Color(r.color).lerp(new Color('#ffffff'), 0.45),
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        });
        const l = new LineLoop(g, m);
        l.raycast = noRaycast;
        return l;
      }),
    [rings],
  );
  return (
    <>
      {objects.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Speed dust: short streaks around the camera that stretch with velocity.

export function SpaceDust({ count = 320, box = 70 }: { count?: number; box?: number }) {
  const { geo, mat } = useMemo(() => {
    const rnd = mulberry32(99);
    const pos = new Float32Array(count * 6);
    const tail = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const x = rnd() * box;
      const y = rnd() * box;
      const z = rnd() * box;
      pos.set([x, y, z, x, y, z], i * 6);
      tail[i * 2] = 0;
      tail[i * 2 + 1] = 1;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('aTail', new BufferAttribute(tail, 1));
    const m = new ShaderMaterial({
      uniforms: {
        uCam: { value: new Vector3() },
        uStreak: { value: new Vector3() },
        uBox: { value: box },
        uColor: { value: new Color('#d9ccff').multiplyScalar(1.3) },
        uOpacity: { value: 0.3 },
      },
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    return { geo: g, mat: m };
  }, [count, box]);

  useFrame((state) => {
    mat.uniforms.uCam.value.copy(state.camera.position);
    const k = getState().reducedMotion ? 0.02 : 0.075;
    mat.uniforms.uStreak.value.copy(ship.vel).multiplyScalar(k);
    mat.uniforms.uOpacity.value = 0.18 + 0.55 * clamp(ship.speed / 36, 0, 1);
  });

  return <lineSegments geometry={geo} material={mat} frustumCulled={false} raycast={noRaycast} />;
}

// ---------------------------------------------------------------------------
// Home dock: the floating launch pad where the adventure begins.

export function HomeDock() {
  const [x, y, z] = DOCK.position;
  const r = DOCK.radius;
  const lights = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * TAU + Math.PI / 8;
        return { x: Math.cos(a) * (r - 0.25), z: Math.sin(a) * (r - 0.25), mat: makeGlow(i % 2 ? '#2de2e6' : '#ff8fc7', 3, 1) };
      }),
    [r],
  );
  useFrame(() => {
    lights.forEach((l, i) => {
      const k = (world.time * 0.9 + i / 8) % 1;
      l.mat.opacity = 0.3 + 0.7 * Math.max(0, 1 - k * 4);
    });
  });
  return (
    <group position={[x, y, z]}>
      {/* platform: top face exactly at DOCK.position.y */}
      <mesh geometry={G.hex} material={std('#eef0ff', { rough: 0.6 })} scale={[r, 0.5, r]} position-y={-0.25} raycast={noRaycast} />
      <mesh geometry={G.hex} material={std('#c6cbf3')} scale={[r * 0.72, 0.04, r * 0.72]} position-y={0.01} raycast={noRaycast} />
      <mesh geometry={G.torusThin} material={glow('#2de2e6', 2.4)} scale={r * 0.55} rotation-x={Math.PI / 2} position-y={0.05} raycast={noRaycast} />
      <mesh geometry={G.hex} material={std('#8a7fc9')} scale={[r * 1.02, 0.35, r * 1.02]} position-y={-0.65} raycast={noRaycast} />
      <mesh geometry={G.cone6} material={std('#7d6fc4')} scale={[r * 0.98, r * 1.3, r * 0.98]} position-y={-0.82 - r * 0.65} rotation-x={Math.PI} raycast={noRaycast} />
      <mesh geometry={G.ico0} material={std('#9d8fe0')} scale={[0.9, 1.2, 0.9]} position={[1.1, -r * 1.4, 0.4]} raycast={noRaycast} />
      {lights.map((l, i) => (
        <mesh key={i} geometry={G.ico0} material={l.mat} scale={0.1} position={[l.x, 0.06, l.z]} raycast={noRaycast} />
      ))}
      {/* little control tower */}
      <group position={[-r * 0.72, 0, -r * 0.32]}>
        <mesh geometry={G.cyl8} material={std('#f6f2ff')} scale={[0.22, 1.8, 0.22]} position-y={0.9} raycast={noRaycast} />
        <mesh geometry={G.cyl8} material={std('#ff8fc7')} scale={[0.42, 0.34, 0.42]} position-y={1.9} raycast={noRaycast} />
        <mesh geometry={G.cyl8} material={glow('#bff6ff', 1.6)} scale={[0.43, 0.1, 0.43]} position-y={1.92} raycast={noRaycast} />
        <Blink color="#ff5e5b" position-y={2.25} size={0.08} speed={2.4} />
      </group>
      {/* floating crates */}
      <Bob amp={0.15} speed={1.1} position={[r * 0.55, 0.42, r * 0.62]}>
        <Spin speed={0.3}>
          <mesh geometry={G.box} material={std('#ffd166')} scale={0.45} raycast={noRaycast} />
        </Spin>
      </Bob>
      <Bob amp={0.12} speed={0.9} phase={1.5} position={[r * 0.82, 0.32, r * 0.15]}>
        <mesh geometry={G.box} material={std('#7cf0c8')} scale={0.32} rotation-y={0.5} raycast={noRaycast} />
      </Bob>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Autopilot route: glowing breadcrumbs ahead of the ship.

const CRUMBS = 140;

export function RouteCrumbs() {
  const ref = useRef<InstancedMesh>(null!);
  const pts = useRef<{ p: Vector3; u: number }[]>([]);
  const version = useRef(-1);
  const m = useMemo(() => new Matrix4(), []);
  const mat = useMemo(() => new MeshBasicMaterial({ color: new Color('#bff6ff').multiplyScalar(2.6), toneMapped: false, transparent: true, opacity: 0.9 }), []);

  useFrame(() => {
    const mesh = ref.current;
    const path = nav.path;
    const active = !!path && !!getState().autopilot;
    if (!active) {
      if (mesh.count !== 0) mesh.count = 0;
      return;
    }
    if (version.current !== nav.version) {
      version.current = nav.version;
      const L = path.getLength();
      const n = Math.min(CRUMBS, Math.max(2, Math.floor(L / 2.6)));
      pts.current = Array.from({ length: n }, (_, i) => {
        const u = (i + 1) / (n + 1);
        return { p: path.getPointAt(u), u };
      });
    }
    let c = 0;
    const prog = nav.progress;
    for (const { p, u } of pts.current) {
      if (u < prog + 0.01) continue;
      const ahead = u - prog;
      const pulse = 0.5 + 0.5 * Math.sin(world.time * 5 - u * 40);
      const s = (0.12 + 0.08 * pulse) * clamp(ahead * 12, 0, 1);
      m.makeScale(s, s, s).setPosition(p);
      mesh.setMatrixAt(c++, m);
    }
    mesh.count = c;
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[G.ico0, mat, CRUMBS]} frustumCulled={false} raycast={noRaycast} />;
}

// ---------------------------------------------------------------------------
// Distant giants for depth (well outside the playable area).

function bandedSphere(seed: number, colors: string[]) {
  const g = new IcosahedronGeometry(1, 3);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const rnd = mulberry32(seed);
  const pal = colors.map((h) => new Color(h));
  const c = new Color();
  for (let i = 0; i < pos.count; i += 3) {
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const band = Math.floor((y * 0.5 + 0.5) * 7 + Math.sin(y * 9) * 0.6);
    c.copy(pal[Math.abs(band) % pal.length]).offsetHSL(0, 0, (rnd() - 0.5) * 0.04);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function DistantPlanets() {
  const giant = useMemo(() => bandedSphere(5, ['#c3a6ff', '#ff9fcf', '#a98bff', '#ffc0dd', '#8f7cf0']), []);
  const moon = useMemo(() => bandedSphere(9, ['#7fe7ff', '#62c9ff', '#a8f3ff']), []);
  const mat = useMemo(() => new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, emissive: new Color('#2a1d63'), emissiveIntensity: 0.6 }), []);
  const ringMat = useMemo(() => glow('#ffc6e6', 0.9, { additive: true, opacity: 0.45 }), []);
  return (
    <group>
      <group position={[-700, 10, 150]}>
        <Spin speed={0.01}>
          <mesh geometry={giant} material={mat} scale={95} raycast={noRaycast} />
        </Spin>
        <group rotation={[72 * DEG, 0, 18 * DEG]}>
          <mesh geometry={G.torus} material={ringMat} scale={[165, 165, 40]} raycast={noRaycast} />
          <mesh geometry={G.torusThin} material={ringMat} scale={[190, 190, 30]} raycast={noRaycast} />
        </group>
      </group>
      <group position={[560, 150, 610]}>
        <mesh geometry={moon} material={mat} scale={38} raycast={noRaycast} />
      </group>
    </group>
  );
}
