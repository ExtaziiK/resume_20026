import { Line } from '@react-three/drei';
import { useFrame, type ThreeElements } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  BufferGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  QuadraticBezierCurve3,
  Quaternion,
  Vector3,
  type Material,
} from 'three';
import type { Line2 } from 'three-stdlib';
import { DEG, dirFromLatLon, lerp, mulberry32, TAU } from '../../lib/math';
import { world } from '../../state/runtime';
import { Blink, Bob, cloudGeometry, G, glow, noRaycast, Orbit, Spin, std } from '../kit';
import type { PlanetBody } from './body';

type GroupProps = ThreeElements['group'];
const Y = new Vector3(0, 1, 0);

export interface ScatterItem {
  lat: number;
  lon: number;
  s: number;
  spin: number;
}

/** Deterministic random points on a planet surface, avoiding anchors and the polar pad. */
export function scatter(
  body: PlanetBody,
  seed: number,
  count: number,
  o: { latMin?: number; latMax?: number; avoid?: Vector3[]; avoidAngle?: number; sMin?: number; sMax?: number; land?: boolean } = {},
): ScatterItem[] {
  const rnd = mulberry32(seed);
  const out: ScatterItem[] = [];
  const avoid = (o.avoid ?? []).map((v) => v.clone().normalize());
  let guard = 0;
  while (out.length < count && guard++ < count * 60) {
    const lat = Math.asin(2 * rnd() - 1) / DEG;
    const lon = rnd() * 360 - 180;
    if (lat < (o.latMin ?? -78) || lat > (o.latMax ?? 60)) continue;
    const dir = dirFromLatLon(lat, lon);
    if (o.land && body.isSea(dir)) continue;
    if (avoid.some((a) => a.angleTo(dir) < (o.avoidAngle ?? 0.38))) continue;
    out.push({ lat, lon, s: lerp(o.sMin ?? 0.7, o.sMax ?? 1.2, rnd()), spin: rnd() * TAU });
  }
  return out;
}

/** One instanced mesh standing on the surface at every scatter item. */
export function SurfaceInstances({
  body,
  items,
  geometry,
  material,
  size,
  offset = 0.5,
  tint,
}: {
  body: PlanetBody;
  items: ScatterItem[];
  geometry: BufferGeometry;
  material: Material;
  size: [number, number, number];
  /** Distance of the geometry center along the normal, in units of item.s. */
  offset?: number;
  tint?: string[];
}) {
  const ref = useRef<InstancedMesh>(null!);
  useLayoutEffect(() => {
    const m = new Matrix4();
    const q = new Quaternion();
    const spin = new Quaternion();
    const sc = new Vector3();
    const p = new Vector3();
    const c = new Color();
    items.forEach((it, i) => {
      const pl = body.place(it.lat, it.lon);
      spin.setFromAxisAngle(Y, it.spin);
      q.copy(pl.quaternion).multiply(spin);
      sc.set(size[0] * it.s, size[1] * it.s, size[2] * it.s);
      p.copy(pl.position).addScaledVector(pl.dir, offset * it.s);
      m.compose(p, q, sc);
      ref.current.setMatrixAt(i, m);
      if (tint) ref.current.setColorAt(i, c.set(tint[i % tint.length]));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [body, items, size, offset, tint]);
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} raycast={noRaycast} />;
}

/** Glowing dashed arc with packets flowing along it (data streams, pipelines, links). */
export function FlowArc({
  from,
  to,
  lift = 1.35,
  color,
  packets = 3,
  speed = 0.32,
  width = 1.6,
  packetSize = 0.13,
  opacity = 0.85,
}: {
  from: Vector3;
  to: Vector3;
  lift?: number;
  color: string;
  packets?: number;
  speed?: number;
  width?: number;
  packetSize?: number;
  opacity?: number;
}) {
  const curve = useMemo(() => {
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const reach = Math.max(from.length(), to.length());
    const ctrl = mid.lengthSq() > 1e-4 ? mid.clone().normalize().multiplyScalar(reach * lift) : mid.clone().setY(reach * lift);
    return new QuadraticBezierCurve3(from.clone(), ctrl, to.clone());
  }, [from, to, lift]);
  const points = useMemo(() => curve.getPoints(40), [curve]);
  const hdr = useMemo(() => new Color(color).multiplyScalar(1.8), [color]);
  const line = useRef<Line2>(null);
  const pk = useRef<InstancedMesh>(null!);
  const mtx = useMemo(() => new Matrix4(), []);
  const p = useMemo(() => new Vector3(), []);
  useFrame((_, dt) => {
    const mat = line.current?.material as unknown as { dashOffset: number } | undefined;
    if (mat) mat.dashOffset -= Math.min(dt, 0.05) * 0.8 * world.motion;
    for (let i = 0; i < packets; i++) {
      const t = (world.anim * speed + i / packets) % 1;
      curve.getPoint(t, p);
      const s = packetSize * (0.6 + 0.4 * Math.sin(t * Math.PI));
      mtx.makeScale(s, s, s).setPosition(p);
      pk.current.setMatrixAt(i, mtx);
    }
    pk.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <Line
        ref={line}
        points={points}
        color={hdr}
        lineWidth={width}
        dashed
        dashSize={0.35}
        gapSize={0.22}
        transparent
        opacity={opacity}
        toneMapped={false}
        raycast={noRaycast}
      />
      <instancedMesh ref={pk} args={[G.ico0, glow(color, 3.2), packets]} frustumCulled={false} raycast={noRaycast} />
    </>
  );
}

/** Floating rock island with a flat top; children sit on the top. */
export function FloatingIsland({
  top = '#eef0f4',
  rock = '#6f7584',
  radius = 1.5,
  seed = 1,
  children,
  ...props
}: GroupProps & { top?: string; rock?: string; radius?: number; seed?: number }) {
  const tilt = useMemo(() => (mulberry32(seed)() - 0.5) * 0.2, [seed]);
  return (
    <group {...props}>
      <group rotation-y={tilt}>
        <mesh geometry={G.cone6} material={std(rock)} scale={[radius, radius * 1.25, radius]} position-y={-radius * 0.62} rotation-x={Math.PI} raycast={noRaycast} />
        <mesh geometry={G.cyl6} material={std(rock)} scale={[radius * 1.02, radius * 0.22, radius * 1.02]} position-y={-0.05} raycast={noRaycast} />
        <mesh geometry={G.cyl6} material={std(top)} scale={[radius * 1.06, 0.2, radius * 1.06]} position-y={0.12} raycast={noRaycast} />
      </group>
      <group position-y={0.22}>{children}</group>
    </group>
  );
}

export function ServerRack({ h = 1, body = '#eceef3', led = '#ffffff', phase = 0, ...props }: GroupProps & { h?: number; body?: string; led?: string; phase?: number }) {
  const slots = Math.max(1, Math.round(h / 0.26));
  return (
    <group {...props}>
      <mesh geometry={G.box} material={std(body, { rough: 0.55 })} scale={[0.6, h, 0.5]} position-y={h / 2} raycast={noRaycast} />
      {Array.from({ length: slots }, (_, i) => (
        <mesh
          key={i}
          geometry={G.box}
          material={glow(i % 2 ? led : '#ffffff', i % 2 ? 2.4 : 1.4)}
          scale={[0.38, 0.045, 0.02]}
          position={[-0.04, 0.17 + i * 0.26, 0.255]}
          raycast={noRaycast}
        />
      ))}
      <Blink color={led} position={[0.22, h - 0.12, 0.26]} size={0.05} speed={3} phase={phase} />
    </group>
  );
}

export function Satellite({ color = '#ffffff', panel = '#1b2232', ...props }: GroupProps & { color?: string; panel?: string }) {
  return (
    <group {...props}>
      <mesh geometry={G.box} material={std('#e6e9ef', { metal: 0.35, rough: 0.4 })} scale={[0.5, 0.5, 0.7]} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(panel, { metal: 0.5, rough: 0.3 })} scale={[1.3, 0.05, 0.46]} position-x={0.95} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(panel, { metal: 0.5, rough: 0.3 })} scale={[1.3, 0.05, 0.46]} position-x={-0.95} raycast={noRaycast} />
      <mesh geometry={G.cyl6} material={std('#a3aab6')} scale={[0.03, 0.5, 0.03]} position-y={0.45} raycast={noRaycast} />
      <Blink color={color} position={[0, 0.72, 0]} size={0.07} speed={2.5} />
    </group>
  );
}

const cloudGeos = [1, 2, 3, 4].map((s) => cloudGeometry(100 + s, 4 + (s % 2)));
export function Cloud({ variant = 0, color = '#ffffff', ...props }: GroupProps & { variant?: number; color?: string }) {
  return (
    <group {...props}>
      <mesh geometry={cloudGeos[variant % cloudGeos.length]} material={std(color, { rough: 0.95 })} raycast={noRaycast} />
    </group>
  );
}

/** Placement helper as a group: local +Y = surface normal. */
export function OnSurface({ body, at, lift = 0, children, spin = 0 }: { body: PlanetBody; at: Vector3; lift?: number; spin?: number; children: ReactNode }) {
  const pl = useMemo(() => body.placeAt(at, lift), [body, at, lift]);
  return (
    <group position={pl.position} quaternion={pl.quaternion}>
      <group rotation-y={spin}>{children}</group>
    </group>
  );
}

/** Floating placement: radial orientation at an arbitrary point. */
export function Radial({ at, children, spin = 0 }: { at: Vector3; spin?: number; children: ReactNode }) {
  const q = useMemo(() => new Quaternion().setFromUnitVectors(Y, at.clone().normalize()), [at]);
  return (
    <group position={at} quaternion={q}>
      <group rotation-y={spin}>{children}</group>
    </group>
  );
}

export { Blink, Bob, Orbit, Spin };
