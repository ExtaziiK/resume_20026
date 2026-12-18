import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import { AdditiveBlending, BackSide, Color, Mesh, MeshStandardMaterial, RingGeometry, ShaderMaterial } from 'three';
import { anchorsOf } from '../../data/anchors';
import type { PlanetDef } from '../../data/planets';
import type { PlanetId } from '../../data/types';
import { damp, dirFromLatLon } from '../../lib/math';
import { world } from '../../state/runtime';
import { getState } from '../../state/store';
import { goToPlanet } from '../../systems/director';
import { FRAMES } from '../../systems/frames';
import { G, glow, makeGlow, noRaycast, std } from '../kit';
import { ATMO_FRAG, ATMO_VERT } from '../shaders';
import { buildPlanetBody, type DrySpot, type PlanetBody } from './body';
import { buildLiquid } from './liquid';
import { NameRing } from './NameRing';

const HALO_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
varying vec3 vN;
varying vec3 vV;
void main(){
  float x = -dot(normalize(vN), normalize(vV));
  float a = pow(clamp(x * 1.55, 0.0, 1.0), 2.6) * uIntensity;
  gl_FragColor = vec4(uColor, a);
}
`;

export interface PlanetCtx {
  R: number;
  def: PlanetDef;
  body: PlanetBody;
}

function clickable(id: PlanetId) {
  const s = getState();
  if (s.classic.open || s.mapOpen) return false;
  if (s.phase === 'flying' || s.phase === 'intro') return true;
  return s.phase === 'landed' && s.active !== id;
}

/** Where structures stand on the ground: kept above the planet's liquid. */
function drySpots(id: PlanetId, R: number, def: PlanetDef): DrySpot[] {
  const spots: DrySpot[] = anchorsOf(id)
    .filter((a) => a.pos.length() < R * 1.2)
    .map((a) => ({ dir: a.pos, inner: 0.22, outer: 0.42 }));
  for (const [lat, lon] of def.body.dry ?? []) spots.push({ dir: dirFromLatLon(lat, lon), inner: 0.13, outer: 0.26 });
  return spots;
}

export function PlanetShell({ id, children }: { id: PlanetId; children?: (ctx: PlanetCtx) => ReactNode }) {
  const f = FRAMES[id];
  const def = f.def;
  const body = useMemo(() => buildPlanetBody(f.R, def.body, drySpots(id, f.R, def)), [id, f, def]);
  const liquid = useMemo(() => buildLiquid(f.R, def.body, body), [f, def, body]);
  const bodyMat = useMemo(
    () => new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.86, metalness: 0.02 }),
    [],
  );
  const rim = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uColor: { value: new Color(def.color2) }, uIntensity: { value: 0.8 }, uPower: { value: 2.6 } },
        vertexShader: ATMO_VERT,
        fragmentShader: ATMO_FRAG,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [def.color2],
  );
  const halo = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uColor: { value: new Color(def.color) }, uIntensity: { value: 0.35 } },
        vertexShader: ATMO_VERT,
        fragmentShader: HALO_FRAG,
        transparent: true,
        depthWrite: false,
        side: BackSide,
        blending: AdditiveBlending,
      }),
    [def.color],
  );
  const hl = useRef(0);

  useFrame((_, dt) => {
    if (liquid) liquid.time.value = world.anim;
    const s = getState();
    // Calm once landed: the panel is the focus then, not the glow.
    const landedHere = s.active === id && (s.phase === 'landed' || s.phase === 'takingOff');
    const target = landedHere
      ? 0.2
      : s.focused === id || world.hover === id || s.autopilot === id || (s.active === id && s.phase === 'landing')
        ? 1
        : 0;
    hl.current = damp(hl.current, target, 3, Math.min(dt, 0.05));
    const pulse = target === 1 ? 0.08 * Math.sin(world.time * 3.2) : 0;
    rim.uniforms.uIntensity.value = 0.5 + hl.current * (0.55 + pulse);
    halo.uniforms.uIntensity.value = 0.14 + hl.current * (0.26 + pulse);
  });

  const ctx = useMemo(() => ({ R: f.R, def, body }), [f.R, def, body]);

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    if (clickable(id)) void goToPlanet(id);
  };
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    world.hover = id;
    if (clickable(id)) document.body.style.cursor = 'pointer';
  };
  const onOut = () => {
    if (world.hover === id) world.hover = null;
    document.body.style.cursor = '';
  };

  return (
    <group position={f.center} rotation-y={f.groupYaw}>
      <mesh geometry={body.geometry} material={bodyMat} onClick={onClick} onPointerOver={onOver} onPointerOut={onOut} />
      {liquid && <mesh geometry={liquid.geometry} material={liquid.material} raycast={noRaycast} />}
      <mesh geometry={G.sphereHi} material={rim} scale={f.R * 1.05} raycast={noRaycast} />
      <mesh geometry={G.sphereHi} material={halo} scale={f.R * 1.34} raycast={noRaycast} />
      <LandingPad R={f.R} color={def.color} />
      <TouchdownRing id={id} R={f.R} color={def.color2} />
      <NameRing id={id} R={f.R} />
      {children?.(ctx)}
    </group>
  );
}

const padRing = new RingGeometry(1.02, 1.16, 6, 1);
const padMat = std('#e6e9ef', { rough: 0.6 });
const padInner = std('#c3c8d2', { rough: 0.7 });

function LandingPad({ R, color }: { R: number; color: string }) {
  const lights = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return { x: Math.sin(a) * 1.5, z: Math.cos(a) * 1.5, mat: makeGlow(color, 3, 1) };
      }),
    [color],
  );
  useFrame(() => {
    lights.forEach((l, i) => {
      const k = (world.time * 1.6 - i / 6) % 1;
      l.mat.opacity = 0.25 + 0.75 * Math.max(0, 1 - Math.abs(k < 0 ? k + 1 : k) * 3);
    });
  });
  return (
    <group position-y={R - 0.1}>
      <mesh geometry={G.hex} material={padMat} scale={[1.65, 0.46, 1.65]} position-y={0.23} raycast={noRaycast} />
      <mesh geometry={G.hex} material={padInner} scale={[1.25, 0.04, 1.25]} position-y={0.47} raycast={noRaycast} />
      <mesh
        geometry={padRing}
        material={glow(color, 2.4)}
        rotation={[-Math.PI / 2, 0, -Math.PI / 2]}
        position-y={0.5}
        raycast={noRaycast}
      />
      {lights.map((l, i) => (
        <mesh key={i} geometry={G.ico0} material={l.mat} position={[l.x, 0.52, l.z]} scale={0.1} raycast={noRaycast} />
      ))}
    </group>
  );
}

function TouchdownRing({ id, R, color }: { id: PlanetId; R: number; color: string }) {
  const ref = useRef<Mesh>(null!);
  const mat = useMemo(() => makeGlow(color, 2.5, 0), [color]);
  useFrame(() => {
    const age = world.time - world.touchdownAt;
    const on = world.touchdownPlanet === id && age >= 0 && age < 1.1;
    ref.current.visible = on;
    if (!on) return;
    const k = age / 1.1;
    ref.current.scale.setScalar(1.2 + k * 3.4);
    mat.opacity = (1 - k) * 0.9;
  });
  return (
    <mesh ref={ref} geometry={G.torusThin} material={mat} rotation-x={Math.PI / 2} position-y={R + 0.42} raycast={noRaycast} />
  );
}
