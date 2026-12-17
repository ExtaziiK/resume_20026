import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial, ShaderMaterial, Vector3 } from 'three';
import { DOCK } from '../data/planets';
import { clamp, mulberry32, TAU } from '../lib/math';
import { nav, ship, world } from '../state/runtime';
import { getState } from '../state/store';
import { Blink, Bob, dishGeometry, G, glow, makeGlow, noRaycast, std } from './kit';
import { DUST_FRAG, DUST_VERT } from './shaders';

// ---------------------------------------------------------------------------
// Neutral light: the planets carry the colour, the light does not.

export function Lights() {
  return (
    <>
      <hemisphereLight args={['#eef2fa', '#3a3f4c', 1.55]} />
      <ambientLight color="#ffffff" intensity={0.3} />
      <directionalLight position={[80, 140, 60]} intensity={1.15} color="#fff8f0" />
    </>
  );
}

// ---------------------------------------------------------------------------
// Satellites: the only things in space besides the planets and the stars.
// They orbit the central star well clear of the flight plane, so they never
// get in the ship's way, nor in front of the chase or landing cameras (which
// sit 10-25 units above the plane): most fly below it, where the chase camera
// looks down on them, and two fly high above.

const SAT = {
  body: std('#e6e9ef', { metal: 0.35, rough: 0.42 }),
  frame: std('#a3aab6', { metal: 0.5, rough: 0.4 }),
  cell: std('#1b2232', { metal: 0.55, rough: 0.3 }),
};
const satDish = dishGeometry(0.62, 0.22, 12);

/** Solar wings along X (faces ±Y), dish towards +Z. */
function SatelliteModel({ variant }: { variant: number }) {
  return (
    <group>
      {variant % 2 === 0 ? (
        <mesh geometry={G.box} material={SAT.body} scale={[0.9, 0.9, 1.25]} raycast={noRaycast} />
      ) : (
        <mesh geometry={G.cyl8} material={SAT.body} scale={[0.52, 1.45, 0.52]} rotation-x={Math.PI / 2} raycast={noRaycast} />
      )}
      <mesh geometry={G.cyl6} material={SAT.frame} scale={[0.05, 4.1, 0.05]} rotation-z={Math.PI / 2} raycast={noRaycast} />
      {[-1, 1].map((side) => (
        <group key={side} position-x={side * 2.1}>
          <mesh geometry={G.box} material={SAT.frame} scale={[2.3, 0.05, 1.14]} raycast={noRaycast} />
          <mesh geometry={G.box} material={SAT.cell} scale={[2.2, 0.07, 1.04]} raycast={noRaycast} />
          {[-0.55, 0, 0.55].map((x) => (
            <mesh key={x} geometry={G.box} material={SAT.frame} scale={[0.03, 0.08, 1.04]} position-x={x} raycast={noRaycast} />
          ))}
        </group>
      ))}
      <group position-z={0.72} rotation-x={Math.PI / 2}>
        <mesh geometry={satDish} material={SAT.body} raycast={noRaycast} />
      </group>
      <mesh geometry={G.cyl6} material={SAT.frame} scale={[0.025, 0.7, 0.025]} position={[0.22, 0.8, -0.3]} raycast={noRaycast} />
      <Blink color="#ffffff" position={[0.22, 1.18, -0.3]} size={0.09} speed={1.6} phase={variant * 1.7} intensity={2.4} />
    </group>
  );
}

const SATELLITES = [
  { r: 56, y: -17, speed: 0.03, phase: 0.3, s: 1.0 },
  { r: 88, y: -26, speed: -0.022, phase: 2.0, s: 1.2 },
  { r: 104, y: 44, speed: 0.019, phase: 4.6, s: 1.15 },
  { r: 120, y: 46, speed: 0.016, phase: 3.4, s: 1.35 },
  { r: 142, y: -27, speed: -0.013, phase: 5.2, s: 1.5 },
  { r: 168, y: -22, speed: 0.011, phase: 1.1, s: 1.45 },
  { r: 196, y: -20, speed: -0.009, phase: 4.0, s: 1.6 },
];

function OrbitingSatellite({ r, y, speed, phase, s, variant }: (typeof SATELLITES)[number] & { variant: number }) {
  const ref = useRef<Group>(null!);
  useFrame(() => {
    ref.current.rotation.y = phase + world.anim * speed;
  });
  return (
    <group ref={ref}>
      <group position={[r, y, 0]} scale={s}>
        {/* solar wings face the star, wings along the orbit */}
        <group rotation-x={Math.PI / 2}>
          <group rotation-z={Math.PI / 2}>
            <SatelliteModel variant={variant} />
          </group>
        </group>
      </group>
    </group>
  );
}

export function Satellites() {
  return (
    <>
      {SATELLITES.map((o, i) => (
        <OrbitingSatellite key={i} {...o} variant={i} />
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Speed dust: faint streaks around the camera that stretch with velocity.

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
        uColor: { value: new Color('#e6ebf5') },
        uOpacity: { value: 0.2 },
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
    mat.uniforms.uOpacity.value = 0.12 + 0.42 * clamp(ship.speed / 36, 0, 1);
  });

  return <lineSegments geometry={geo} material={mat} frustumCulled={false} raycast={noRaycast} />;
}

// ---------------------------------------------------------------------------
// Home dock: the small station the ship launches from.

export function HomeDock() {
  const [x, y, z] = DOCK.position;
  const r = DOCK.radius;
  const lights = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * TAU + Math.PI / 8;
        return { x: Math.cos(a) * (r - 0.25), z: Math.sin(a) * (r - 0.25), mat: makeGlow('#dfe8ff', 2.4, 1) };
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
      <mesh geometry={G.hex} material={std('#e7eaf0', { rough: 0.6 })} scale={[r, 0.5, r]} position-y={-0.25} raycast={noRaycast} />
      <mesh geometry={G.hex} material={std('#c3c8d2')} scale={[r * 0.72, 0.04, r * 0.72]} position-y={0.01} raycast={noRaycast} />
      <mesh geometry={G.torusThin} material={glow('#dfe8ff', 1.7)} scale={r * 0.55} rotation-x={Math.PI / 2} position-y={0.05} raycast={noRaycast} />
      <mesh geometry={G.hex} material={std('#5d6371')} scale={[r * 1.02, 0.35, r * 1.02]} position-y={-0.65} raycast={noRaycast} />
      <mesh geometry={G.cone6} material={std('#474c58', { metal: 0.3, rough: 0.55 })} scale={[r * 0.98, r * 1.1, r * 0.98]} position-y={-0.82 - r * 0.55} rotation-x={Math.PI} raycast={noRaycast} />
      {lights.map((l, i) => (
        <mesh key={i} geometry={G.ico0} material={l.mat} scale={0.09} position={[l.x, 0.06, l.z]} raycast={noRaycast} />
      ))}
      {/* control tower */}
      <group position={[-r * 0.72, 0, -r * 0.32]}>
        <mesh geometry={G.cyl8} material={std('#f1f3f7')} scale={[0.22, 1.8, 0.22]} position-y={0.9} raycast={noRaycast} />
        <mesh geometry={G.cyl8} material={std('#8a919e', { metal: 0.3 })} scale={[0.42, 0.34, 0.42]} position-y={1.9} raycast={noRaycast} />
        <mesh geometry={G.cyl8} material={glow('#dfe8ff', 1.4)} scale={[0.43, 0.1, 0.43]} position-y={1.92} raycast={noRaycast} />
        <Blink color="#ffffff" position-y={2.25} size={0.08} speed={2.4} />
      </group>
      {/* cargo */}
      <Bob amp={0.12} speed={0.9} position={[r * 0.55, 0.32, r * 0.62]}>
        <mesh geometry={G.box} material={std('#d5d9e1')} scale={0.42} rotation-y={0.3} raycast={noRaycast} />
      </Bob>
      <Bob amp={0.1} speed={0.8} phase={1.5} position={[r * 0.82, 0.26, r * 0.15]}>
        <mesh geometry={G.box} material={std('#9aa1ad')} scale={0.3} rotation-y={0.5} raycast={noRaycast} />
      </Bob>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Autopilot route: small white markers ahead of the ship.

const CRUMBS = 140;

export function RouteCrumbs() {
  const ref = useRef<InstancedMesh>(null!);
  const pts = useRef<{ p: Vector3; u: number }[]>([]);
  const version = useRef(-1);
  const m = useMemo(() => new Matrix4(), []);
  const mat = useMemo(() => new MeshBasicMaterial({ color: new Color('#e3eaff').multiplyScalar(1.6), toneMapped: false, transparent: true, opacity: 0.7 }), []);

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
      const n = Math.min(CRUMBS, Math.max(2, Math.floor(L / 3.2)));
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
      const pulse = 0.5 + 0.5 * Math.sin(world.time * 4 - u * 40);
      const s = (0.08 + 0.04 * pulse) * clamp(ahead * 12, 0, 1);
      m.makeScale(s, s, s).setPosition(p);
      mesh.setMatrixAt(c++, m);
    }
    mesh.count = c;
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={ref} args={[G.ico0, mat, CRUMBS]} frustumCulled={false} raycast={noRaycast} />;
}
