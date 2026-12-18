import { useMemo } from 'react';
import { anchorOf } from '../../data/anchors';
import { TAU } from '../../lib/math';
import { G, gearGeometry, glow, Motes, noRaycast, std } from '../kit';
import { Blink, Bob, Orbit, Radial, scatter, Spin, SurfaceInstances } from './decor';
import { PlanetShell, type PlanetCtx } from './PlanetShell';

const smallGear = gearGeometry(9, 0.42, 0.34, 0.12, 0.16);

function MasterMonument() {
  return (
    <group>
      <mesh geometry={G.hex} material={std('#eef3fc')} scale={[0.95, 0.22, 0.95]} raycast={noRaycast} />
      <mesh geometry={G.hex} material={glow('#ffd166', 2.2)} scale={[0.98, 0.04, 0.98]} position-y={0.12} raycast={noRaycast} />
      <mesh geometry={G.cone6} material={std('#8fa6d6')} scale={[0.9, 0.9, 0.9]} position-y={-0.55} rotation-x={Math.PI} raycast={noRaycast} />
      <Bob amp={0.12} speed={1.2} position-y={1.35}>
        <Spin speed={0.45}>
          <mesh geometry={G.oct} material={std('#ffe7a3', { emissive: '#ffb347', ei: 1.4, rough: 0.25 })} scale={[0.5, 1.2, 0.5]} raycast={noRaycast} />
        </Spin>
        <Spin speed={-0.7}>
          <group rotation-x={Math.PI / 2}>
            <mesh geometry={G.torusThin} material={glow('#ffd166', 2.4)} scale={0.95} raycast={noRaycast} />
          </group>
        </Spin>
      </Bob>
    </group>
  );
}

function LicenceMonument() {
  const books = ['#7fa8e8', '#ffd166', '#4f78c8'];
  return (
    <group>
      {books.map((c, i) => (
        <mesh key={i} geometry={G.box} material={std(c)} scale={[1.3 - i * 0.14, 0.24, 0.9 - i * 0.08]} position={[i * 0.06, 0.12 + i * 0.25, -i * 0.04]} rotation-y={i * 0.18} raycast={noRaycast} />
      ))}
      <mesh geometry={G.box} material={std('#fff6dc')} scale={[1.22, 0.16, 0.84]} position={[0.02, 0.12, 0.04]} raycast={noRaycast} />
      <mesh geometry={G.cone6} material={std('#8fa6d6')} scale={[0.85, 0.8, 0.85]} position-y={-0.48} rotation-x={Math.PI} raycast={noRaycast} />
      <group position={[0, 1.15, 0]}>
        <Spin speed={0.9} axis="z">
          <mesh geometry={smallGear} material={std('#ffd166', { metal: 0.4, rough: 0.35 })} raycast={noRaycast} />
        </Spin>
      </group>
    </group>
  );
}

function CertMedal() {
  return (
    <group>
      <mesh geometry={G.box} material={std('#ff9f43')} scale={[0.14, 0.9, 0.03]} position={[-0.16, -0.45, 0]} rotation-z={0.2} raycast={noRaycast} />
      <mesh geometry={G.box} material={std('#ff9f43')} scale={[0.14, 0.9, 0.03]} position={[0.16, -0.45, 0]} rotation-z={-0.2} raycast={noRaycast} />
      <Spin speed={0.6}>
        <group position-y={0.45}>
          <mesh geometry={G.hex} material={std('#ffd166', { metal: 0.55, rough: 0.3 })} scale={[0.75, 0.14, 0.75]} rotation-x={Math.PI / 2} raycast={noRaycast} />
          <mesh geometry={G.hex} material={glow('#fff2c4', 1.8)} scale={[0.55, 0.16, 0.55]} rotation-x={Math.PI / 2} raycast={noRaycast} />
          <mesh geometry={G.oct} material={std('#ff9f43', { emissive: '#ff9f43', ei: 0.9 })} scale={[0.26, 0.26, 0.12]} position-z={0.1} raycast={noRaycast} />
          <mesh geometry={G.oct} material={std('#ff9f43', { emissive: '#ff9f43', ei: 0.9 })} scale={[0.26, 0.26, 0.12]} position-z={-0.1} raycast={noRaycast} />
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
              <mesh geometry={G.box} material={glow(i % 2 ? '#9cc8ff' : '#ffd166', 1.9)} scale={0.38} raycast={noRaycast} />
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
            material={glow('#dce8ff', 1.4)}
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
    () => scatter(body, 41, 16, { land: true, avoid: [master.pos, licence.pos, cert.pos], avoidAngle: 0.3, sMin: 0.6, sMax: 1.2 }),
    [body, master.pos, licence.pos, cert.pos],
  );
  const domes = useMemo(() => scatter(body, 43, 8, { land: true, avoid: [master.pos, licence.pos, cert.pos], avoidAngle: 0.3, sMin: 0.5, sMax: 0.9 }), [body, master.pos, licence.pos, cert.pos]);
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
          <Blink color="#ffd166" position={[0, 1.15, 0]} size={0.08} />
        </Bob>
      </Radial>

      {/* snow drifting round the planet */}
      <Motes count={90} shell={[R * 1.15, R * 2.0]} travel={-R * 0.9} speed={0.05} size={3.2} color="#ffffff" opacity={0.85} twinkle={0.2} wobble={0.25} seed={79} />

      {/* glowing glyph rings */}
      <group rotation={[0.5, 0, 0.3]}>
        <Spin speed={0.18}>
          <mesh geometry={G.torusThin} material={glow('#a9c8ff', 1.6, { additive: true, opacity: 0.8 })} scale={R * 1.62} rotation-x={Math.PI / 2} raycast={noRaycast} />
          {glyphs.map((a, i) => (
            <mesh
              key={i}
              geometry={i % 2 ? G.tet : G.oct}
              material={glow(i % 2 ? '#ffd166' : '#dce8ff', 2.2)}
              scale={0.2}
              position={[Math.cos(a) * R * 1.62, 0, Math.sin(a) * R * 1.62]}
              raycast={noRaycast}
            />
          ))}
        </Spin>
      </group>
      <group rotation={[-0.4, 0, -0.5]}>
        <Spin speed={-0.12}>
          {/* blended, not added, so it stays gold where it passes in front of the bright ice */}
          <mesh geometry={G.torusThin} material={glow('#ffd166', 1.4, { opacity: 0.6 })} scale={R * 1.85} rotation-x={Math.PI / 2} raycast={noRaycast} />
        </Spin>
      </group>

      {/* a little blockchain — node operator interest */}
      <Orbit radius={R * 2.15} speed={0.07} tilt={-0.25} tiltZ={0.15} phase={4.4}>
        <Blockchain />
      </Orbit>

      <Orbit radius={R * 2.6} speed={0.06} tilt={0.35} phase={1.2}>
        <mesh geometry={G.ico1} material={std('#d4dcec')} scale={0.85} raycast={noRaycast} />
      </Orbit>
      <Orbit radius={R * 2.9} speed={-0.05} tilt={-0.2} tiltZ={0.3} phase={2.9}>
        <mesh geometry={G.ico1} material={std('#ffe2a1')} scale={0.6} raycast={noRaycast} />
      </Orbit>

      <SurfaceInstances body={body} items={pillars} geometry={G.cyl6} material={std('#ffffff')} size={[0.1, 0.9, 0.1]} offset={0.42} tint={['#fff1c8', '#ffd166', '#dfe8f8']} />
      <SurfaceInstances body={body} items={domes} geometry={G.ico1} material={std('#ffffff')} size={[0.32, 0.22, 0.32]} offset={0.02} tint={['#ffffff', '#cfe3ff']} />
    </>
  );
}

export function EducationPlanet() {
  return <PlanetShell id="education">{(ctx) => <EducationDecor {...ctx} />}</PlanetShell>;
}
