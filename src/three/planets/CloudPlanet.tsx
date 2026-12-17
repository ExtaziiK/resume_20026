import { useMemo } from 'react';
import { anchorOf, type Anchor } from '../../data/anchors';
import { dirFromLatLon } from '../../lib/math';
import { setPlanetColliders } from '../../systems/colliders';
import { G, glow, noRaycast } from '../kit';
import { Blink, Bob, Cloud, FloatingIsland, FlowArc, Orbit, Radial, scatter, ServerRack, Spin } from './decor';
import { PlanetShell, type PlanetCtx } from './PlanetShell';
import { planetTone } from '../../data/planets';

/** Every colour on this planet is a shade of its hue (see data/palette.ts). */
const C = planetTone('cloud');

const REGIONS = ['aws', 'azure', 'gcp'].map((k) => anchorOf('cloud', k));
setPlanetColliders(
  'cloud',
  REGIONS.map((a) => [a.pos.x, a.pos.y, a.pos.z, 2.3]),
);

function CloudRegion({ anchor, seed }: { anchor: Anchor; seed: number }) {
  return (
    <Radial at={anchor.pos}>
      <Bob amp={0.28} speed={0.8} phase={seed * 1.7}>
        <FloatingIsland top={C('#e9fbff')} rock={C('#7f8fe0')} radius={1.55} seed={seed}>
          <ServerRack h={1.05} led={C(anchor.color)} position={[-0.45, 0, 0.15]} phase={seed} />
          <ServerRack h={0.78} led={C(anchor.color)} position={[0.38, 0, -0.25]} phase={seed + 1.3} rotation-y={0.4} />
          <Cloud variant={seed} scale={0.42} position={[0.75, 1.05, 0.55]} />
          <Cloud variant={seed + 1} scale={0.32} position={[-0.95, 0.75, -0.6]} />
          <mesh geometry={G.cyl6} material={glow(C(anchor.color), 1.6)} scale={[1.6, 0.03, 1.6]} position-y={0.02} raycast={noRaycast} />
          <Blink color={C(anchor.color)} position={[-0.45, 1.35, 0.15]} size={0.11} speed={1.8} phase={seed} />
        </FloatingIsland>
        <Spin speed={0.35}>
          <group rotation-x={Math.PI / 2}>
            <mesh geometry={G.torusThin} material={glow(C(anchor.color), 2.2)} scale={2.15} raycast={noRaycast} />
          </group>
        </Spin>
      </Bob>
    </Radial>
  );
}

function CloudDecor({ R, body }: PlanetCtx) {
  const clouds = useMemo(() => scatter(body, 21, 11, { latMin: -50, latMax: 48, sMin: 0.75, sMax: 1.25 }), [body]);
  const servers = useMemo(
    () => [
      { r: 1.45, speed: 0.16, tilt: 0.3, tiltZ: 0.1, phase: 0.5 },
      { r: 1.52, speed: 0.13, tilt: -0.35, tiltZ: 0.2, phase: 2.2 },
      { r: 1.48, speed: 0.15, tilt: 0.12, tiltZ: -0.4, phase: 4.1 },
      { r: 1.58, speed: 0.11, tilt: -0.1, tiltZ: 0.45, phase: 5.4 },
      { r: 1.42, speed: 0.18, tilt: 0.5, tiltZ: -0.1, phase: 3.1 },
    ],
    [],
  );
  return (
    <>
      {/* drifting cloud layer */}
      <Spin speed={0.025}>
        {clouds.map((c, i) => (
          <Radial key={i} at={dirFromLatLon(c.lat, c.lon).multiplyScalar(R * 1.17)} spin={c.spin}>
            <Cloud variant={i} scale={0.55 * c.s} />
          </Radial>
        ))}
      </Spin>

      {REGIONS.map((a, i) => (
        <CloudRegion key={a.key} anchor={a} seed={i + 1} />
      ))}

      {/* links between the three cloud regions */}
      <FlowArc from={REGIONS[0].pos} to={REGIONS[1].pos} color={C('#ff9f43')} lift={1.05} packets={4} speed={0.22} />
      <FlowArc from={REGIONS[1].pos} to={REGIONS[2].pos} color={C('#4d8dff')} lift={1.05} packets={4} speed={0.25} />
      <FlowArc from={REGIONS[2].pos} to={REGIONS[0].pos} color={C('#3ee6a0')} lift={1.12} packets={4} speed={0.2} />

      {/* floating servers */}
      {servers.map((s, i) => (
        <Orbit key={i} radius={R * s.r} speed={s.speed} tilt={s.tilt} tiltZ={s.tiltZ} phase={s.phase}>
          <Spin speed={0.5}>
            <ServerRack h={0.8} led={i % 2 ? C('#2de2e6') : C('#ffffff')} scale={0.55} phase={i} position-y={-0.2} />
          </Spin>
        </Orbit>
      ))}
    </>
  );
}

export function CloudPlanet() {
  return <PlanetShell id="cloud">{(ctx) => <CloudDecor {...ctx} />}</PlanetShell>;
}
