import { Billboard } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, Color, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { anchorOf } from '../../data/anchors';
import { TAU } from '../../lib/math';
import { world } from '../../state/runtime';
import { dishGeometry, G, glow, noRaycast, std } from '../kit';
import { Blink, Bob, FlowArc, OnSurface, Radial, scatter, Spin, SurfaceInstances } from './decor';
import { PlanetShell, type PlanetCtx } from './PlanetShell';
import { planetTone } from '../../data/planets';

/** Every colour on this planet is a shade of its hue (see data/palette.ts). */
const C = planetTone('engineering');

const dish = dishGeometry(0.55, 0.22, 12);
const screenGeo = new PlaneGeometry(2.6, 1.5);
const screenMat = new MeshBasicMaterial({
  color: new Color(C('#3d7bff')).multiplyScalar(0.55),
  transparent: true,
  opacity: 0.55,
  blending: AdditiveBlending,
  depthWrite: false,
  toneMapped: false,
});

function DataCenter({ length = 2.4, depth = 1.1 }: { length?: number; depth?: number }) {
  const ref = useRef<InstancedMesh>(null!);
  const windows = useMemo(() => {
    const list: [number, number, number][] = [];
    const n = Math.round(length / 0.42);
    for (let side = -1; side <= 1; side += 2)
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < n; i++) list.push([-length / 2 + 0.28 + i * ((length - 0.56) / Math.max(n - 1, 1)), 0.25 + row * 0.24, (side * depth) / 2 + side * 0.01]);
    return list;
  }, [length, depth]);
  useLayoutEffect(() => {
    const m = new Matrix4();
    const c = new Color();
    windows.forEach((w, i) => {
      m.makeScale(0.22, 0.1, 0.02).setPosition(w[0], w[1], w[2]);
      ref.current.setMatrixAt(i, m);
      ref.current.setColorAt(i, c.set(i % 5 === 0 ? C('#ffd166') : C('#5ef0b0')));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [windows]);
  const winMat = useMemo(() => new MeshBasicMaterial({ color: new Color(2.2, 2.2, 2.2), toneMapped: false }), []);
  return (
    <group>
      <mesh geometry={G.box} material={std(C('#eef7f2'))} scale={[length, 0.62, depth]} position-y={0.31} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(C('#9fd8c4'))} scale={[length + 0.06, 0.08, depth + 0.06]} position-y={0.64} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(C('#c8d6e8'))} scale={[0.4, 0.22, 0.4]} position={[-length / 3, 0.78, 0]} raycast={noRaycast} />
      <mesh geometry={G.cyl8} material={std(C('#c8d6e8'))} scale={[0.18, 0.18, 0.18]} position={[length / 4, 0.76, 0.15]} raycast={noRaycast} />
      <instancedMesh ref={ref} args={[G.box, winMat, windows.length]} raycast={noRaycast} />
    </group>
  );
}

function MonitoringTower() {
  const legs = [0, 1, 2, 3].map((i) => (i / 4) * TAU + TAU / 8);
  return (
    <group>
      {legs.map((a, i) => (
        <mesh
          key={i}
          geometry={G.cyl6}
          material={std(C('#f0f3ff'))}
          scale={[0.05, 3.2, 0.05]}
          position={[Math.cos(a) * 0.32, 1.6, Math.sin(a) * 0.32]}
          rotation={[Math.sin(a) * 0.09, 0, -Math.cos(a) * 0.09]}
          raycast={noRaycast}
        />
      ))}
      {[0.8, 1.6, 2.4].map((y, i) => (
        <mesh key={i} geometry={G.cyl6} material={std(C('#ff7a6b'))} scale={[0.44 - y * 0.06, 0.06, 0.44 - y * 0.06]} position-y={y} raycast={noRaycast} />
      ))}
      <mesh geometry={G.hex} material={std(C('#e6ecff'))} scale={[0.36, 0.12, 0.36]} position-y={3.2} raycast={noRaycast} />
      <Spin speed={0.8} position-y={3.35}>
        <group rotation-x={-0.9} position-z={0.05}>
          <mesh geometry={dish} material={std(C('#ffffff'), { rough: 0.4 })} raycast={noRaycast} />
          <mesh geometry={G.cyl6} material={std(C('#9aa3c7'))} scale={[0.02, 0.35, 0.02]} position-y={0.2} raycast={noRaycast} />
        </group>
      </Spin>
      <Blink color={C('#ff5e5b')} position-y={3.9} size={0.09} speed={2.6} />
    </group>
  );
}

function Dashboard() {
  const ref = useRef<InstancedMesh>(null!);
  const BARS = 9;
  const m = useMemo(() => new Matrix4(), []);
  useLayoutEffect(() => {
    const c = new Color();
    for (let i = 0; i < BARS; i++) ref.current.setColorAt(i, c.set(i % 3 === 0 ? C('#ff7a6b') : i % 3 === 1 ? C('#5ef0b0') : C('#7fb2ff')));
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, []);
  useFrame(() => {
    for (let i = 0; i < BARS; i++) {
      const h = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(world.anim * (0.9 + i * 0.17) + i * 1.3));
      m.makeScale(0.17, h, 0.05).setPosition(-1.0 + i * 0.25, -0.55 + h / 2, 0.03);
      ref.current.setMatrixAt(i, m);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  const barMat = useMemo(() => new MeshBasicMaterial({ color: new Color(2, 2, 2), toneMapped: false }), []);
  return (
    <Billboard>
      <mesh geometry={screenGeo} material={screenMat} raycast={noRaycast} />
      <mesh geometry={G.box} material={glow(C('#7fb2ff'), 2)} scale={[2.66, 0.04, 0.04]} position-y={0.75} raycast={noRaycast} />
      <mesh geometry={G.box} material={glow(C('#7fb2ff'), 2)} scale={[2.66, 0.04, 0.04]} position-y={-0.75} raycast={noRaycast} />
      <mesh geometry={G.box} material={glow(C('#ffffff'), 1.4)} scale={[0.9, 0.06, 0.02]} position={[-0.75, 0.55, 0.02]} raycast={noRaycast} />
      <instancedMesh ref={ref} args={[G.box, barMat, BARS]} frustumCulled={false} raycast={noRaycast} />
    </Billboard>
  );
}

function PacketRing({ R }: { R: number }) {
  const ref = useRef<InstancedMesh>(null!);
  const COUNT = 28;
  useLayoutEffect(() => {
    const m = new Matrix4();
    const c = new Color();
    for (let i = 0; i < COUNT; i++) {
      const a = (i / COUNT) * TAU;
      const s = i % 4 === 0 ? 0.22 : 0.14;
      m.makeScale(s, s, s).setPosition(Math.cos(a) * R * 1.78, 0, Math.sin(a) * R * 1.78);
      ref.current.setMatrixAt(i, m);
      ref.current.setColorAt(i, c.set(i % 4 === 0 ? C('#ffd166') : C('#5ef0b0')));
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [R]);
  const mat = useMemo(() => new MeshBasicMaterial({ color: new Color(2.2, 2.2, 2.2), toneMapped: false }), []);
  return (
    <group rotation={[-0.32, 0, 0.22]}>
      <Spin speed={0.12}>
        <instancedMesh ref={ref} args={[G.box, mat, COUNT]} raycast={noRaycast} />
      </Spin>
    </group>
  );
}

function EngineeringDecor({ R, body }: PlanetCtx) {
  const dc = anchorOf('engineering', 'datacenter');
  const mon = anchorOf('engineering', 'monitoring');
  const dash = anchorOf('engineering', 'dashboard');
  const dc2 = useMemo(() => body.place(4, -14), [body]);
  const trees = useMemo(
    () => scatter(body, 17, 34, { land: true, avoid: [dc.pos, mon.pos, dc2.position], avoidAngle: 0.36, sMin: 0.55, sMax: 1.1 }),
    [body, dc.pos, mon.pos, dc2.position],
  );
  const antennas = useMemo(() => [body.place(-20, 30), body.place(40, 70), body.place(10, -80)], [body]);
  const top = (v: Vector3, h: number) => v.clone().normalize().multiplyScalar(body.surfaceRadius(v.clone().normalize()) + h);
  const pts = useMemo(() => [top(dc.pos, 0.9), top(mon.pos, 3.4), dash.pos.clone()], [body]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <OnSurface body={body} at={dc.pos} spin={0.6}>
        <DataCenter />
      </OnSurface>
      <group position={dc2.position} quaternion={dc2.quaternion}>
        <group rotation-y={-0.4}>
          <DataCenter length={1.6} depth={0.9} />
        </group>
      </group>
      <OnSurface body={body} at={mon.pos}>
        <MonitoringTower />
      </OnSurface>
      <Radial at={dash.pos}>
        <Bob amp={0.15} speed={1.1}>
          <Dashboard />
        </Bob>
      </Radial>

      {antennas.map((a, i) => (
        <group key={i} position={a.position} quaternion={a.quaternion}>
          <mesh geometry={G.cyl6} material={std(C('#e8f0ff'))} scale={[0.05, 1.3, 0.05]} position-y={0.65} raycast={noRaycast} />
          <Blink color={i === 1 ? C('#ffd166') : C('#5ef0b0')} position-y={1.35} size={0.07} speed={2 + i} />
        </group>
      ))}

      <FlowArc from={pts[0]} to={pts[1]} color={C('#5ef0b0')} lift={1.18} packets={3} speed={0.32} />
      <FlowArc from={pts[1]} to={pts[2]} color={C('#ff7a6b')} lift={1.12} packets={3} speed={0.28} />
      <FlowArc from={pts[2]} to={pts[0]} color={C('#7fb2ff')} lift={1.1} packets={3} speed={0.3} />

      <SurfaceInstances body={body} items={trees} geometry={G.cyl6} material={std(C('#7a5a48'))} size={[0.07, 0.36, 0.07]} offset={0.16} />
      <SurfaceInstances
        body={body}
        items={trees}
        geometry={G.cone6}
        material={std(C('#ffffff'))}
        size={[0.36, 0.9, 0.36]}
        offset={0.75}
        tint={[C('#27c277'), C('#3ee6a0'), C('#1fae6a'), C('#7cf0c8')]}
      />

      <PacketRing R={R} />
    </>
  );
}

export function EngineeringPlanet() {
  return <PlanetShell id="engineering">{(ctx) => <EngineeringDecor {...ctx} />}</PlanetShell>;
}
