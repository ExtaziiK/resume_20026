import { Sparkles } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Mesh } from 'three';
import { anchorOf } from '../../data/anchors';
import { world } from '../../state/runtime';
import { dishGeometry, G, glow, makeGlow, noRaycast, std } from '../kit';
import { Blink, OnSurface, Orbit, Satellite, scatter, Spin, SurfaceInstances } from './decor';
import { PlanetShell, type PlanetCtx } from './PlanetShell';
import { planetTone } from '../../data/planets';

/** Every colour on this planet is a shade of its hue (see data/palette.ts). */
const C = planetTone('contact');

const bigDish = dishGeometry(0.95, 0.4, 16);

function SignalRings({ color }: { color: string }) {
  const mats = useMemo(() => [0, 1, 2].map(() => makeGlow(color, 2.6, 0)), [color]);
  const refs = useRef<(Mesh | null)[]>([]);
  useFrame(() => {
    for (let i = 0; i < 3; i++) {
      const k = (world.anim * 0.45 + i / 3) % 1;
      const mesh = refs.current[i];
      if (!mesh) continue;
      mesh.scale.setScalar(0.35 + k * 2.8);
      mats[i].opacity = Math.pow(1 - k, 1.6) * 0.95;
    }
  });
  return (
    <group rotation-x={Math.PI / 2}>
      {mats.map((m, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          geometry={G.torusThin}
          material={m}
          raycast={noRaycast}
        />
      ))}
    </group>
  );
}

function Beacon() {
  const orb = useRef<Mesh>(null!);
  useFrame(() => {
    orb.current.scale.setScalar(0.34 + Math.sin(world.time * 3) * 0.05);
  });
  return (
    <group>
      <mesh geometry={G.hex} material={std(C('#fff0f3'))} scale={[0.75, 0.35, 0.75]} position-y={0.17} raycast={noRaycast} />
      <mesh geometry={G.cyl8} material={std(C('#fff7f8'), { rough: 0.5 })} scale={[0.13, 3.7, 0.13]} position-y={2.05} raycast={noRaycast} />
      {[1.0, 1.9, 2.8].map((y, i) => (
        <mesh key={i} geometry={G.cyl8} material={std(i === 1 ? C('#ff8fc7') : C('#ff7a6b'))} scale={[0.26, 0.1, 0.26]} position-y={y} raycast={noRaycast} />
      ))}
      <mesh geometry={G.cone8} material={std(C('#ffd1dc'))} scale={[0.32, 0.3, 0.32]} position-y={3.95} rotation-x={Math.PI} raycast={noRaycast} />
      <mesh ref={orb} geometry={G.ico1} material={glow(C('#ff7a6b'), 3.2)} position-y={4.35} raycast={noRaycast} />
      <group position-y={4.35}>
        <SignalRings color={C('#ff8fc7')} />
      </group>
      <Sparkles count={22} scale={[3.2, 3.2, 3.2]} position-y={4.2} size={3} speed={0.3} color={C('#ffc2d6')} noise={0.5} />
    </group>
  );
}

function Station() {
  return (
    <group>
      <mesh geometry={G.sphere} material={std(C('#fff4f6'), { smooth: true, rough: 0.5 })} scale={[0.85, 0.62, 0.85]} raycast={noRaycast} />
      <mesh geometry={G.cyl8} material={glow(C('#ff8fc7'), 1.8)} scale={[0.87, 0.06, 0.87]} position-y={0.18} raycast={noRaycast} />
      <mesh geometry={G.cyl6} material={std(C('#e9dbe2'))} scale={[0.07, 0.9, 0.07]} position={[0, 0.95, 0]} raycast={noRaycast} />
      <Spin speed={0.3} position-y={1.4}>
        <group rotation-x={-0.75}>
          <mesh geometry={bigDish} material={std(C('#ffffff'), { rough: 0.45 })} raycast={noRaycast} />
          <mesh geometry={G.cyl6} material={std(C('#c9b3c0'))} scale={[0.025, 0.55, 0.025]} position-y={0.3} raycast={noRaycast} />
          <Blink color={C('#ff7a6b')} position-y={0.6} size={0.06} speed={3.2} />
        </group>
      </Spin>
      <mesh geometry={G.box} material={glow(C('#ffd1dc'), 1.6)} scale={[0.3, 0.18, 0.03]} position={[0, 0.25, 0.83]} raycast={noRaycast} />
    </group>
  );
}

function Envelope({ tint = C('#ff8fc7') }: { tint?: string }) {
  return (
    <group>
      <mesh geometry={G.box} material={std(C('#fffafc'), { rough: 0.6 })} scale={[0.8, 0.52, 0.06]} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(tint)} scale={[0.5, 0.05, 0.07]} position={[-0.19, 0.08, 0.01]} rotation-z={-0.6} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(tint)} scale={[0.5, 0.05, 0.07]} position={[0.19, 0.08, 0.01]} rotation-z={0.6} raycast={noRaycast} />
      <mesh geometry={G.ico0} material={glow(C('#ff7a6b'), 2)} scale={0.07} position={[0, -0.06, 0.05]} raycast={noRaycast} />
    </group>
  );
}

function ContactDecor({ R, body }: PlanetCtx) {
  const beacon = anchorOf('contact', 'beacon');
  const station = anchorOf('contact', 'station');
  const corals = useMemo(() => scatter(body, 61, 26, { avoid: [beacon.pos, station.pos], avoidAngle: 0.4, sMin: 0.5, sMax: 1.0 }), [body, beacon.pos, station.pos]);
  return (
    <>
      <OnSurface body={body} at={beacon.pos}>
        <Beacon />
      </OnSurface>
      <OnSurface body={body} at={station.pos} spin={-0.6}>
        <Station />
      </OnSurface>

      <Orbit radius={R * 1.75} speed={0.14} tilt={0.4} phase={0.3}>
        <Spin speed={0.4}>
          <Satellite scale={0.6} color={C('#ff7a6b')} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 2.05} speed={-0.1} tilt={-0.3} tiltZ={0.35} phase={2.4}>
        <Spin speed={-0.3}>
          <Satellite scale={0.55} color={C('#ff8fc7')} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 2.35} speed={0.08} tilt={0.1} tiltZ={-0.45} phase={4.5}>
        <Spin speed={0.5}>
          <Satellite scale={0.5} color={C('#ffd166')} />
        </Spin>
      </Orbit>

      <Orbit radius={R * 1.55} speed={0.2} tilt={-0.5} phase={1.4}>
        <Spin speed={0.8} axis="x">
          <Envelope />
        </Spin>
      </Orbit>
      <Orbit radius={R * 1.62} speed={0.17} tilt={0.25} tiltZ={0.5} phase={4.1}>
        <Spin speed={-0.7}>
          <Envelope tint={C('#ff7a6b')} />
        </Spin>
      </Orbit>

      <SurfaceInstances body={body} items={corals} geometry={G.cone6} material={std(C('#ffffff'))} size={[0.2, 0.6, 0.2]} offset={0.28} tint={[C('#ff8fc7'), C('#ffb199'), C('#ff7a6b'), C('#ffd1dc')]} />
      <SurfaceInstances body={body} items={corals} geometry={G.ico1} material={std(C('#ffffff'))} size={[0.16, 0.16, 0.16]} offset={0.62} tint={[C('#ffd1dc'), C('#ffffff'), C('#ffe08a')]} />
    </>
  );
}

export function ContactPlanet() {
  return <PlanetShell id="contact">{(ctx) => <ContactDecor {...ctx} />}</PlanetShell>;
}
