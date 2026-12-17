import { useMemo } from 'react';
import { anchorOf } from '../../data/anchors';
import { TAU } from '../../lib/math';
import { G, gearGeometry, glow, noRaycast, std } from '../kit';
import { Blink, Bob, Orbit, Radial, scatter, Spin, SurfaceInstances } from './decor';
import { PlanetShell, type PlanetCtx } from './PlanetShell';
import { planetTone } from '../../data/planets';

/** Every colour on this planet is a shade of its hue (see data/palette.ts). */
const C = planetTone('education');

const smallGear = gearGeometry(9, 0.42, 0.34, 0.12, 0.16);

function MasterMonument() {
  return (
    <group>
      <mesh geometry={G.hex} material={std(C('#efe8ff'))} scale={[0.95, 0.22, 0.95]} raycast={noRaycast} />
      <mesh geometry={G.hex} material={glow(C('#ffd166'), 2.2)} scale={[0.98, 0.04, 0.98]} position-y={0.12} raycast={noRaycast} />
      <mesh geometry={G.cone6} material={std(C('#9b86e6'))} scale={[0.9, 0.9, 0.9]} position-y={-0.55} rotation-x={Math.PI} raycast={noRaycast} />
      <Bob amp={0.12} speed={1.2} position-y={1.35}>
        <Spin speed={0.45}>
          <mesh geometry={G.oct} material={std(C('#ffe7a3'), { emissive: C('#ffb347'), ei: 1.4, rough: 0.25 })} scale={[0.5, 1.2, 0.5]} raycast={noRaycast} />
        </Spin>
        <Spin speed={-0.7}>
          <group rotation-x={Math.PI / 2}>
            <mesh geometry={G.torusThin} material={glow(C('#ffd166'), 2.4)} scale={0.95} raycast={noRaycast} />
          </group>
        </Spin>
      </Bob>
    </group>
  );
}

function LicenceMonument() {
  const books = [C('#b69cff'), C('#ffd166'), C('#8f6bff')];
  return (
    <group>
      {books.map((c, i) => (
        <mesh key={i} geometry={G.box} material={std(c)} scale={[1.3 - i * 0.14, 0.24, 0.9 - i * 0.08]} position={[i * 0.06, 0.12 + i * 0.25, -i * 0.04]} rotation-y={i * 0.18} raycast={noRaycast} />
      ))}
      <mesh geometry={G.box} material={std(C('#fff6dc'))} scale={[1.22, 0.16, 0.84]} position={[0.02, 0.12, 0.04]} raycast={noRaycast} />
      <mesh geometry={G.cone6} material={std(C('#9b86e6'))} scale={[0.85, 0.8, 0.85]} position-y={-0.48} rotation-x={Math.PI} raycast={noRaycast} />
      <group position={[0, 1.15, 0]}>
        <Spin speed={0.9} axis="z">
          <mesh geometry={smallGear} material={std(C('#ffd166'), { metal: 0.4, rough: 0.35 })} raycast={noRaycast} />
        </Spin>
      </group>
    </group>
  );
}

function CertMedal() {
  return (
    <group>
      <mesh geometry={G.box} material={std(C('#ff9f43'))} scale={[0.14, 0.9, 0.03]} position={[-0.16, -0.45, 0]} rotation-z={0.2} raycast={noRaycast} />
      <mesh geometry={G.box} material={std(C('#ff9f43'))} scale={[0.14, 0.9, 0.03]} position={[0.16, -0.45, 0]} rotation-z={-0.2} raycast={noRaycast} />
      <Spin speed={0.6}>
        <group position-y={0.45}>
          <mesh geometry={G.hex} material={std(C('#ffd166'), { metal: 0.55, rough: 0.3 })} scale={[0.75, 0.14, 0.75]} rotation-x={Math.PI / 2} raycast={noRaycast} />
          <mesh geometry={G.hex} material={glow(C('#fff2c4'), 1.8)} scale={[0.55, 0.16, 0.55]} rotation-x={Math.PI / 2} raycast={noRaycast} />
          <mesh geometry={G.oct} material={std(C('#ff9f43'), { emissive: C('#ff9f43'), ei: 0.9 })} scale={[0.26, 0.26, 0.12]} position-z={0.1} raycast={noRaycast} />
          <mesh geometry={G.oct} material={std(C('#ff9f43'), { emissive: C('#ff9f43'), ei: 0.9 })} scale={[0.26, 0.26, 0.12]} position-z={-0.1} raycast={noRaycast} />
        </group>
      </Spin>
    </group>
  );
}

function Blockchain() {
  const blocks = 6;
  return (
    <group>
      {Array.from({ length: blocks }, (_, i) => {
        const a = (i / blocks) * 0.9;
        const x = Math.cos(a) * 3 - 3;
        const z = Math.sin(a) * 3;
        return (
          <group key={i} position={[x, 0, z]}>
            <Spin speed={0.6 + i * 0.1} axis="x">
              <mesh geometry={G.box} material={glow(i % 2 ? C('#b69cff') : C('#ffd166'), 1.9)} scale={0.38} raycast={noRaycast} />
            </Spin>
          </group>
        );
      })}
      {Array.from({ length: blocks - 1 }, (_, i) => {
        const a = ((i + 0.5) / blocks) * 0.9;
        return (
          <mesh
            key={`l${i}`}
            geometry={G.cyl6}
            material={glow(C('#e6dcff'), 1.4)}
            scale={[0.04, 0.46, 0.04]}
            position={[Math.cos(a) * 3 - 3, 0, Math.sin(a) * 3]}
            rotation={[Math.PI / 2, -a, 0, 'YXZ']}
            raycast={noRaycast}
          />
        );
      })}
    </group>
  );
}

function EducationDecor({ R, body }: PlanetCtx) {
  const master = anchorOf('education', 'master');
  const licence = anchorOf('education', 'licence');
  const cert = anchorOf('education', 'aws-cert');
  const pillars = useMemo(
    () => scatter(body, 41, 16, { avoid: [master.pos, licence.pos, cert.pos], avoidAngle: 0.3, sMin: 0.6, sMax: 1.2 }),
    [body, master.pos, licence.pos, cert.pos],
  );
  const domes = useMemo(() => scatter(body, 43, 8, { avoid: [master.pos, licence.pos, cert.pos], avoidAngle: 0.3, sMin: 0.5, sMax: 0.9 }), [body, master.pos, licence.pos, cert.pos]);
  const glyphs = useMemo(() => Array.from({ length: 8 }, (_, i) => (i / 8) * TAU), []);

  return (
    <>
      <Radial at={master.pos}>
        <Bob amp={0.2} speed={0.9}>
          <MasterMonument />
        </Bob>
      </Radial>
      <Radial at={licence.pos}>
        <Bob amp={0.2} speed={0.8} phase={1.4}>
          <LicenceMonument />
        </Bob>
      </Radial>
      <Radial at={cert.pos}>
        <Bob amp={0.22} speed={1} phase={2.6}>
          <CertMedal />
          <Blink color={C('#ffd166')} position={[0, 1.15, 0]} size={0.08} />
        </Bob>
      </Radial>

      {/* glowing glyph rings */}
      <group rotation={[0.5, 0, 0.3]}>
        <Spin speed={0.18}>
          <mesh geometry={G.torusThin} material={glow(C('#b69cff'), 1.6, { additive: true, opacity: 0.8 })} scale={R * 1.62} rotation-x={Math.PI / 2} raycast={noRaycast} />
          {glyphs.map((a, i) => (
            <mesh
              key={i}
              geometry={i % 2 ? G.tet : G.oct}
              material={glow(i % 2 ? C('#ffd166') : C('#d8c8ff'), 2.2)}
              scale={0.2}
              position={[Math.cos(a) * R * 1.62, 0, Math.sin(a) * R * 1.62]}
              raycast={noRaycast}
            />
          ))}
        </Spin>
      </group>
      <group rotation={[-0.4, 0, -0.5]}>
        <Spin speed={-0.12}>
          <mesh geometry={G.torusThin} material={glow(C('#ffd166'), 1.4, { additive: true, opacity: 0.6 })} scale={R * 1.85} rotation-x={Math.PI / 2} raycast={noRaycast} />
        </Spin>
      </group>

      {/* a little blockchain — node operator interest */}
      <Orbit radius={R * 2.15} speed={0.07} tilt={-0.25} tiltZ={0.15} phase={4.4}>
        <Blockchain />
      </Orbit>

      <Orbit radius={R * 2.6} speed={0.06} tilt={0.35} phase={1.2}>
        <mesh geometry={G.ico1} material={std(C('#d8ccff'))} scale={0.85} raycast={noRaycast} />
      </Orbit>
      <Orbit radius={R * 2.9} speed={-0.05} tilt={-0.2} tiltZ={0.3} phase={2.9}>
        <mesh geometry={G.ico1} material={std(C('#ffe2a1'))} scale={0.6} raycast={noRaycast} />
      </Orbit>

      <SurfaceInstances body={body} items={pillars} geometry={G.cyl6} material={std(C('#fff1c8'))} size={[0.1, 0.9, 0.1]} offset={0.42} tint={[C('#fff1c8'), C('#ffd166'), C('#e3d8ff')]} />
      <SurfaceInstances body={body} items={domes} geometry={G.ico1} material={std(C('#ffffff'))} size={[0.32, 0.22, 0.32]} offset={0.02} tint={[C('#b69cff'), C('#ffd166')]} />
    </>
  );
}

export function EducationPlanet() {
  return <PlanetShell id="education">{(ctx) => <EducationDecor {...ctx} />}</PlanetShell>;
}
