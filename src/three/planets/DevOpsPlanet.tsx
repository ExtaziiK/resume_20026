import { useFrame } from '@react-three/fiber';
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import { Color, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TorusGeometry, Vector3 } from 'three';
import { anchorOf } from '../../data/anchors';
import { TAU } from '../../lib/math';
import { world } from '../../state/runtime';
import { G, gearGeometry, glow, Motes, noRaycast, std } from '../kit';
import { Blink, FlowArc, OnSurface, scatter, ServerRack, Spin, SurfaceInstances } from './decor';
import { PlanetShell, type PlanetCtx } from './PlanetShell';

const CONTAINER_COLORS = ['#4c9be8', '#ffd166', '#ff8a3d', '#ece7e1', '#3fbfa8', '#d9483b'];
const bigGear = gearGeometry(14, 1.6, 1.36, 0.42, 0.42);
const Yaxis = new Vector3(0, 1, 0);

function PipelineRing({ R }: { R: number }) {
  const r = R * 1.52;
  const tube = useMemo(() => new TorusGeometry(r, 0.13, 6, 72), [r]);
  const ref = useRef<InstancedMesh>(null!);
  const COUNT = 14;
  useLayoutEffect(() => {
    const c = new Color();
    for (let i = 0; i < COUNT; i++) ref.current.setColorAt(i, c.set(CONTAINER_COLORS[i % CONTAINER_COLORS.length]));
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, []);
  const m = useMemo(() => new Matrix4(), []);
  const q = useMemo(() => new Quaternion(), []);
  const p = useMemo(() => new Vector3(), []);
  const s = useMemo(() => new Vector3(0.6, 0.34, 0.34), []);
  useFrame(() => {
    for (let i = 0; i < COUNT; i++) {
      const a = (i / COUNT) * TAU + world.anim * 0.2;
      p.set(Math.cos(a) * r, 0.32, Math.sin(a) * r);
      q.setFromAxisAngle(Yaxis, -(a + Math.PI / 2));
      m.compose(p, q, s);
      ref.current.setMatrixAt(i, m);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group rotation={[0.28, 0, 0.14]}>
      <mesh geometry={tube} material={std('#5d6470', { metal: 0.45, rough: 0.38 })} rotation-x={Math.PI / 2} raycast={noRaycast} />
      <mesh geometry={G.torusThin} material={glow('#ffb347', 2.2)} scale={r} rotation-x={Math.PI / 2} position-y={0.12} raycast={noRaycast} />
      <instancedMesh ref={ref} args={[G.box, std('#ffffff', { rough: 0.6 }), COUNT]} frustumCulled={false} raycast={noRaycast} />
    </group>
  );
}

function Steam(props: { position?: [number, number, number] }) {
  const mats = useMemo(() => [0, 1, 2].map(() => new MeshStandardMaterial({ color: '#fff4ec', transparent: true, opacity: 0.8, flatShading: true, roughness: 1, depthWrite: false })), []);
  const refs = useRef<(Mesh | null)[]>([]);
  useFrame(() => {
    for (let i = 0; i < 3; i++) {
      const k = (world.anim * 0.45 + i / 3) % 1;
      const mesh = refs.current[i];
      if (!mesh) continue;
      mesh.position.set(Math.sin(k * 5 + i) * 0.12, k * 1.7, 0);
      mesh.scale.setScalar(0.16 + k * 0.34);
      mats[i].opacity = (1 - k) * 0.75;
    }
  });
  return (
    <group {...props}>
      {mats.map((mat, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          geometry={G.ico0}
          material={mat}
          raycast={noRaycast}
        />
      ))}
    </group>
  );
}

function Conveyor() {
  const ref = useRef<InstancedMesh>(null!);
  const COUNT = 4;
  useLayoutEffect(() => {
    const c = new Color();
    for (let i = 0; i < COUNT; i++) ref.current.setColorAt(i, c.set(CONTAINER_COLORS[(i * 2) % CONTAINER_COLORS.length]));
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, []);
  const m = useMemo(() => new Matrix4(), []);
  useFrame(() => {
    for (let i = 0; i < COUNT; i++) {
      const k = (world.anim * 0.3 + i / COUNT) % 1;
      const sc = Math.min(1, Math.min(k, 1 - k) * 8);
      m.makeScale(0.32 * sc, 0.22 * sc, 0.26 * sc).setPosition(-1.15 + k * 2.3, 1.06, 0);
      ref.current.setMatrixAt(i, m);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[G.box, std('#ffffff'), COUNT]} frustumCulled={false} raycast={noRaycast} />;
}

function DevOpsDecor({ R, body }: PlanetCtx) {
  const cluster = anchorOf('devops', 'cluster');
  const pipeline = anchorOf('devops', 'pipeline');
  const gearPlace = useMemo(() => body.place(2, 74, -0.9), [body]);
  const rocks = useMemo(
    () => scatter(body, 3, 22, { land: true, avoid: [cluster.pos, pipeline.pos, gearPlace.position], avoidAngle: 0.42, sMin: 0.4, sMax: 0.9 }),
    [body, cluster.pos, pipeline.pos, gearPlace.position],
  );
  const servers = useMemo(() => [body.place(-14, -8), body.place(44, 8), body.place(-8, 38)], [body]);
  const overLava = useCallback((d: Vector3) => body.isSea(d) && d.y < 0.8, [body]);
  const top = (v: Vector3, h: number) => v.clone().normalize().multiplyScalar(body.surfaceRadius(v.clone().normalize()) + h);
  const arcs = useMemo(
    () => [top(cluster.pos, 1.9), top(pipeline.pos, 1.5), servers[0].position.clone().addScaledVector(servers[0].dir, 1.1)],
    [body], // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <>
      <PipelineRing R={R} />

      {/* embers rising from the lava */}
      <Motes count={70} shell={[R * 0.985, R * 1.02]} where={overLava} travel={R * 0.55} speed={0.16} size={6} color="#ff9a4a" intensity={2.4} twinkle={0.3} wobble={0.1} seed={41} />

      {/* container yard + crane */}
      <OnSurface body={body} at={cluster.pos} spin={0.5}>
        <mesh geometry={G.box} material={std('#4a4547')} scale={[2.2, 0.16, 1.6]} position-y={0.08} raycast={noRaycast} />
        {[0, 1, 2].map((x) =>
          [0, 1].map((z) =>
            [0, 1].map((y) =>
              (x + z + y) % 3 === 2 && y === 1 ? null : (
                <mesh
                  key={`${x}${y}${z}`}
                  geometry={G.box}
                  material={std(CONTAINER_COLORS[(x * 2 + z + y * 3) % CONTAINER_COLORS.length], { rough: 0.6 })}
                  scale={[0.62, 0.34, 0.34]}
                  position={[-0.68 + x * 0.68, 0.34 + y * 0.36, -0.22 + z * 0.4]}
                  raycast={noRaycast}
                />
              ),
            ),
          ),
        )}
        <group position={[0.95, 0, -0.55]}>
          <mesh geometry={G.box} material={std('#ffd166')} scale={[0.14, 2.1, 0.14]} position-y={1.05} raycast={noRaycast} />
          <Spin speed={0.4} position-y={2.05}>
            <mesh geometry={G.box} material={std('#ffd166')} scale={[1.9, 0.12, 0.14]} position-x={-0.55} raycast={noRaycast} />
            <mesh geometry={G.box} material={std('#9a9ea6')} scale={[0.02, 0.6, 0.02]} position={[-1.3, -0.3, 0]} raycast={noRaycast} />
            <mesh geometry={G.box} material={std('#ff8a3d')} scale={[0.4, 0.22, 0.24]} position={[-1.3, -0.66, 0]} raycast={noRaycast} />
          </Spin>
          <Blink color="#ff5e5b" position-y={2.18} size={0.07} speed={3} />
        </group>
      </OnSurface>

      {/* CI/CD factory with conveyor and steam */}
      <OnSurface body={body} at={pipeline.pos} spin={-0.3}>
        <mesh geometry={G.box} material={std('#ece6df')} scale={[2.6, 0.8, 1.1]} position-y={0.4} raycast={noRaycast} />
        <mesh geometry={G.box} material={std('#ffb35c')} scale={[2.64, 0.12, 1.14]} position-y={0.86} raycast={noRaycast} />
        <mesh geometry={G.box} material={std('#3a3a40')} scale={[2.5, 0.08, 0.42]} position-y={0.95} raycast={noRaycast} />
        <Conveyor />
        {[-0.9, -0.3, 0.3, 0.9].map((x, i) => (
          <mesh key={i} geometry={G.box} material={glow(i % 2 ? '#ffd166' : '#2de2e6', 2.2)} scale={[0.32, 0.12, 0.02]} position={[x, 0.45, 0.56]} raycast={noRaycast} />
        ))}
        <mesh geometry={G.cyl8} material={std('#a9a3a0')} scale={[0.18, 1.1, 0.18]} position={[1.05, 1.35, -0.3]} raycast={noRaycast} />
        <Steam position={[1.05, 1.95, -0.3]} />
      </OnSurface>

      {/* server blocks */}
      {servers.map((s, i) => (
        <group key={i} position={s.position} quaternion={s.quaternion}>
          <ServerRack h={0.9 + i * 0.2} led={i === 1 ? '#ffd166' : '#2de2e6'} phase={i} />
          <ServerRack h={0.7} led="#ff8a3d" position={[0.7, 0, 0.1]} phase={i + 2} />
        </group>
      ))}

      {/* deployment links */}
      <FlowArc from={arcs[0]} to={arcs[1]} color="#ffd166" lift={1.22} packets={3} speed={0.35} />
      <FlowArc from={arcs[1]} to={arcs[2]} color="#4cc9ff" lift={1.25} packets={3} speed={0.3} />

      {/* half-buried machinery */}
      <group position={gearPlace.position} quaternion={gearPlace.quaternion}>
        <group rotation-y={Math.PI / 2}>
          <Spin speed={0.35} axis="z">
            <mesh geometry={bigGear} material={std('#8e939c', { metal: 0.5, rough: 0.35 })} raycast={noRaycast} />
          </Spin>
        </group>
      </group>

      <SurfaceInstances body={body} items={rocks} geometry={G.dodeca} material={std('#ffffff')} size={[0.34, 0.26, 0.34]} offset={0.08} tint={['#5b4c48', '#76402f', '#463c3d']} />
    </>
  );
}

export function DevOpsPlanet() {
  return <PlanetShell id="devops">{(ctx) => <DevOpsDecor {...ctx} />}</PlanetShell>;
}
