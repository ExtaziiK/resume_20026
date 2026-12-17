import { Sparkles } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import { CatmullRomCurve3, Color, Float32BufferAttribute, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import { anchorOf, CAREER_KEYS, type Anchor } from '../../data/anchors';
import { damp } from '../../lib/math';
import { world } from '../../state/runtime';
import { getState, setState } from '../../state/store';
import { setPlanetColliders } from '../../systems/colliders';
import { G, glow, makeGlow, noRaycast, std, tubeFromPoints } from '../kit';
import { Blink, Bob, Cloud, FloatingIsland, Radial, Spin } from './decor';
import { PlanetShell, type PlanetCtx } from './PlanetShell';
import { planetTone } from '../../data/planets';

/** Every colour on this planet is a shade of its hue (see data/palette.ts). */
const C = planetTone('career');

const STATIONS = CAREER_KEYS.map((k) => anchorOf('career', k));
setPlanetColliders(
  'career',
  STATIONS.map((a) => [a.pos.x, a.pos.y, a.pos.z, 2.1]),
);

function SupportHut({ color }: { color: string }) {
  return (
    <group>
      <mesh geometry={G.hex} material={std(C('#f2f6ff'))} scale={[0.7, 0.62, 0.7]} position-y={0.31} raycast={noRaycast} />
      <mesh geometry={G.cone6} material={std(color)} scale={[0.92, 0.7, 0.92]} position-y={0.97} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(C('#3b3f6b'))} scale={[0.26, 0.36, 0.04]} position={[0, 0.18, 0.62]} raycast={noRaycast} />
      <mesh geometry={G.box} material={glow(C('#ffd166'), 2)} scale={[0.2, 0.14, 0.03]} position={[0.42, 0.4, 0.42]} rotation-y={Math.PI / 4} raycast={noRaycast} />
      <mesh geometry={G.cyl6} material={std(C('#d6dcf5'))} scale={[0.03, 0.5, 0.03]} position-y={1.5} raycast={noRaycast} />
      <Blink color={color} position-y={1.78} size={0.07} />
    </group>
  );
}

function LeadTower({ color }: { color: string }) {
  return (
    <group>
      <mesh geometry={G.box} material={std(C('#f2fff9'))} scale={[0.95, 0.9, 0.95]} position-y={0.45} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(color)} scale={[1.0, 0.1, 1.0]} position-y={0.92} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(C('#e1fff3'))} scale={[0.66, 0.8, 0.66]} position-y={1.38} raycast={noRaycast} />
      <mesh geometry={G.cone4} material={std(color)} scale={[0.62, 0.5, 0.62]} position-y={2.03} rotation-y={Math.PI / 4} raycast={noRaycast} />
      {[-0.22, 0.22].map((x, i) => (
        <mesh key={i} geometry={G.box} material={glow(C('#ffffff'), 1.6)} scale={[0.16, 0.2, 0.03]} position={[x, 0.5, 0.49]} raycast={noRaycast} />
      ))}
      <mesh geometry={G.cyl6} material={std(C('#d6dcf5'))} scale={[0.025, 0.7, 0.025]} position={[0, 2.55, 0]} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(C('#ff8fc7'))} scale={[0.36, 0.2, 0.02]} position={[0.19, 2.78, 0]} raycast={noRaycast} />
    </group>
  );
}

function CloudTower({ color }: { color: string }) {
  return (
    <group>
      <mesh geometry={G.cyl8} material={std(C('#f6f2ff'))} scale={[0.46, 2.4, 0.46]} position-y={1.2} raycast={noRaycast} />
      {[0.7, 1.4, 2.1].map((y, i) => (
        <mesh key={i} geometry={G.cyl8} material={std(color)} scale={[0.6, 0.08, 0.6]} position-y={y} raycast={noRaycast} />
      ))}
      {[0.4, 1.05, 1.75].map((y, i) => (
        <mesh key={i} geometry={G.box} material={glow(C('#c9b6ff'), 2)} scale={[0.14, 0.18, 0.02]} position={[0, y, 0.46]} raycast={noRaycast} />
      ))}
      <Cloud variant={2} scale={0.55} position={[0, 2.7, 0]} />
      <Cloud variant={3} scale={0.34} position={[0.55, 2.45, 0.3]} />
      <Blink color={color} position={[0, 3.25, 0]} size={0.09} speed={2.2} />
    </group>
  );
}

function CrystalSpire({ color }: { color: string }) {
  return (
    <group>
      <mesh geometry={G.hex} material={std(C('#fff3e0'))} scale={[0.8, 0.4, 0.8]} position-y={0.2} raycast={noRaycast} />
      <mesh geometry={G.hex} material={glow(color, 2.2)} scale={[0.83, 0.05, 0.83]} position-y={0.42} raycast={noRaycast} />
      <Bob amp={0.15} speed={1.2} position-y={2.15}>
        <Spin speed={0.5}>
          <mesh geometry={G.oct} material={std(C('#ffe2a8'), { emissive: color, ei: 1.8, rough: 0.25 })} scale={[0.62, 1.75, 0.62]} raycast={noRaycast} />
        </Spin>
        <Spin speed={-0.9}>
          <group rotation-x={1.25}>
            <mesh geometry={G.torusThin} material={glow(C('#ff8fc7'), 2.6)} scale={1.25} raycast={noRaycast} />
          </group>
        </Spin>
        <Spin speed={0.7}>
          <group rotation-z={1.05}>
            <mesh geometry={G.torusThin} material={glow(C('#ffd166'), 2.6)} scale={1.5} raycast={noRaycast} />
          </group>
        </Spin>
      </Bob>
      <Sparkles count={26} scale={[3, 4.4, 3]} position-y={2.1} size={3.5} speed={0.35} color={C('#ffd166')} noise={0.6} />
      <Blink color={C('#fff2c4')} position-y={4.25} size={0.12} speed={2} />
    </group>
  );
}

const STRUCTURES = [SupportHut, LeadTower, CloudTower, CrystalSpire];
const hitMat = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
/** Index of the station under the pointer (-1 = none). */
let hoverStation = -1;

function onCareer() {
  const s = getState();
  return s.active === 'career' && s.phase === 'landed' && !s.classic.open && !s.mapOpen;
}

function Station({ anchor, index }: { anchor: Anchor; index: number }) {
  const scaleRef = useRef<Group>(null!);
  const ringMat = useMemo(() => makeGlow(anchor.color, 2.4, 0.5), [anchor.color]);
  const Structure = STRUCTURES[index];
  const isLatest = index === STRUCTURES.length - 1;

  useFrame((_, dt) => {
    const here = onCareer();
    const selected = here && getState().careerStep === index;
    const hovered = here && hoverStation === index;
    const target = selected ? 1.14 : hovered ? 1.06 : 1;
    const k = damp(scaleRef.current.scale.x, target, 6, Math.min(dt, 0.05));
    scaleRef.current.scale.setScalar(k);
    ringMat.opacity = selected ? 0.95 : isLatest ? 0.7 : 0.4;
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6 || !onCareer()) return;
    e.stopPropagation();
    setState({ careerStep: index });
  };
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    if (!onCareer()) return;
    e.stopPropagation();
    hoverStation = index;
    document.body.style.cursor = 'pointer';
  };
  const onOut = () => {
    if (hoverStation === index) hoverStation = -1;
    document.body.style.cursor = '';
  };

  return (
    <Radial at={anchor.pos}>
      <Bob amp={0.22} speed={0.85} phase={index * 1.3}>
        <group ref={scaleRef}>
          <group onClick={onClick} onPointerOver={onOver} onPointerOut={onOut}>
            <FloatingIsland top={isLatest ? C('#fff0c9') : C('#f3f0ff')} rock={isLatest ? C('#c98a5a') : '#6f7584'} radius={1.35} seed={index + 4}>
              <Structure color={anchor.color} />
            </FloatingIsland>
            {/* invisible, generous hit area */}
            <mesh geometry={G.cyl8} material={hitMat} scale={[1.6, 3.6, 1.6]} position-y={1.2} />
          </group>
          <group rotation-x={Math.PI / 2} position-y={0.3}>
            <mesh geometry={G.torusThin} material={ringMat} scale={1.75} raycast={noRaycast} />
          </group>
        </group>
      </Bob>
    </Radial>
  );
}

function TimelinePath() {
  const { geo, curve } = useMemo(() => {
    const pts = STATIONS.map((a) => a.pos.clone().add(a.pos.clone().normalize().multiplyScalar(0.1)));
    const c = new CatmullRomCurve3(pts, false, 'centripetal');
    const samples = c.getPoints(80);
    const sides = 5;
    const g = tubeFromPoints(samples, 0.07, sides);
    const colors: number[] = [];
    const stops = STATIONS.map((a) => new Color(a.color));
    const tmp = new Color();
    samples.forEach((_, i) => {
      const t = (i / (samples.length - 1)) * (stops.length - 1);
      const a = Math.min(Math.floor(t), stops.length - 2);
      tmp.copy(stops[a]).lerp(stops[a + 1], t - a);
      for (let s = 0; s < sides; s++) colors.push(tmp.r, tmp.g, tmp.b);
    });
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    return { geo: g, curve: c };
  }, []);
  const mat = useMemo(() => new MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new Color(1.8, 1.8, 1.8) }), []);
  const pk = useRef<InstancedMesh>(null!);
  const m = useMemo(() => new Matrix4(), []);
  const p = useMemo(() => new Vector3(), []);
  const PACKETS = 5;
  useFrame(() => {
    for (let i = 0; i < PACKETS; i++) {
      const t = (world.anim * 0.12 + i / PACKETS) % 1;
      curve.getPoint(t, p);
      const s = 0.16 + 0.06 * Math.sin(t * Math.PI);
      m.makeScale(s, s, s).setPosition(p);
      pk.current.setMatrixAt(i, m);
    }
    pk.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <mesh geometry={geo} material={mat} raycast={noRaycast} />
      <instancedMesh ref={pk} args={[G.ico0, glow(C('#ffffff'), 3), PACKETS]} frustumCulled={false} raycast={noRaycast} />
    </>
  );
}

function CareerDecor({ R }: PlanetCtx): ReactNode {
  return (
    <>
      {STATIONS.map((a, i) => (
        <Station key={a.key} anchor={a} index={i} />
      ))}
      <TimelinePath />
      <group rotation={[Math.PI / 2 - 0.2, 0, 0.1]}>
        <Spin speed={0.05} axis="z">
          <mesh geometry={G.torusThin} material={glow(C('#ffd166'), 1.3, { additive: true, opacity: 0.5 })} scale={R * 1.32} raycast={noRaycast} />
        </Spin>
      </group>
    </>
  );
}

export function CareerPlanet() {
  return <PlanetShell id="career">{(ctx) => <CareerDecor {...ctx} />}</PlanetShell>;
}
