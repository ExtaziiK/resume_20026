import { useMemo } from 'react';
import { anchorOf } from '../../data/anchors';
import { dirFromLatLon } from '../../lib/math';
import { G, glow, noRaycast, std } from '../kit';
import { Bob, Cloud, OnSurface, Orbit, Radial, scatter, Spin, SurfaceInstances } from './decor';
import { PlanetShell, type PlanetCtx } from './PlanetShell';

function IdentityDecor({ R, body }: PlanetCtx) {
  const monument = anchorOf('identity', 'monument');

  const trees = useMemo(
    () => scatter(body, 5, 26, { land: true, avoid: [monument.pos], avoidAngle: 0.42, sMin: 0.55, sMax: 1.1 }),
    [body, monument.pos],
  );
  const crystals = useMemo(
    () => scatter(body, 9, 12, { land: true, avoid: [monument.pos], avoidAngle: 0.42, sMin: 0.5, sMax: 0.9 }),
    [body, monument.pos],
  );
  // clouds drift along their latitude, well south of the monument
  const clouds = useMemo(() => scatter(body, 7, 9, { latMin: -58, latMax: 12, sMin: 0.7, sMax: 1.15 }), [body]);
  const treeTint = useMemo(() => ['#3f9a45', '#2f7d3a', '#5fb14e', '#7cc35a'], []);
  const crystalTint = useMemo(() => ['#a8dcff', '#ffffff', '#7cc4ff'], []);

  return (
    <>
      {/* the monument: a floating crystal on a plinth */}
      <OnSurface body={body} at={monument.pos}>
        <mesh geometry={G.hex} material={std('#e7eaf0')} scale={[1.35, 0.3, 1.35]} position-y={0.15} raycast={noRaycast} />
        <mesh geometry={G.hex} material={std('#9cc4f2')} scale={[1.0, 0.42, 1.0]} position-y={0.5} raycast={noRaycast} />
        <mesh geometry={G.hex} material={glow('#4fb6ff', 2)} scale={[1.03, 0.05, 1.03]} position-y={0.73} raycast={noRaycast} />
        <Bob amp={0.18} speed={1.3} position-y={2.45}>
          <Spin speed={0.55}>
            <mesh
              geometry={G.oct}
              material={std('#a6dcff', { emissive: '#2a8cff', ei: 1.4, rough: 0.25, metal: 0.1 })}
              scale={[0.66, 1.6, 0.66]}
              raycast={noRaycast}
            />
          </Spin>
          <Spin speed={-0.8}>
            <group rotation-x={1.15}>
              <mesh geometry={G.torusThin} material={glow('#5aa9ff', 2.4)} scale={1.3} raycast={noRaycast} />
            </group>
          </Spin>
          <Spin speed={0.6}>
            <group rotation-z={1.0}>
              <mesh geometry={G.torusThin} material={glow('#e9eefc', 1.6)} scale={1.55} raycast={noRaycast} />
            </group>
          </Spin>
        </Bob>
      </OnSurface>

      {/* crystal trees */}
      <SurfaceInstances body={body} items={trees} geometry={G.cyl6} material={std('#7a5a3c')} size={[0.07, 0.4, 0.07]} offset={0.18} />
      <SurfaceInstances body={body} items={trees} geometry={G.cone6} material={std('#ffffff')} size={[0.34, 0.85, 0.34]} offset={0.75} tint={treeTint} />
      <SurfaceInstances
        body={body}
        items={crystals}
        geometry={G.oct}
        material={std('#ffffff', { emissive: '#2a8cff', ei: 0.5, rough: 0.3 })}
        size={[0.22, 0.55, 0.22]}
        offset={0.3}
        tint={crystalTint}
      />

      {/* weather over the ocean */}
      <Spin speed={0.02}>
        {clouds.map((c, i) => (
          <Radial key={i} at={dirFromLatLon(c.lat, c.lon).multiplyScalar(R * 1.16)} spin={c.spin}>
            <Cloud variant={i} scale={0.5 * c.s} />
          </Radial>
        ))}
      </Spin>

      {/* floating geometric structures */}
      <Orbit radius={R * 1.62} speed={0.16} tilt={0.35} phase={0.4}>
        <Spin speed={0.9}>
          <mesh geometry={G.oct} material={std('#9fc8ff')} scale={0.55} raycast={noRaycast} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 1.78} speed={0.12} tilt={-0.25} tiltZ={0.2} phase={2.1}>
        <Spin speed={-0.7} axis="x">
          <mesh geometry={G.tet} material={std('#e4e8f0')} scale={0.6} raycast={noRaycast} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 1.7} speed={0.14} tilt={0.15} tiltZ={-0.35} phase={3.8}>
        <Spin speed={0.6} axis="z">
          <mesh geometry={G.box} material={std('#7cb0f0')} scale={0.55} raycast={noRaycast} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 1.9} speed={0.1} tilt={-0.4} phase={5.0}>
        <Spin speed={0.8}>
          <mesh geometry={G.torus} material={std('#cfd5e0')} scale={0.42} raycast={noRaycast} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 1.55} speed={0.18} tilt={0.55} tiltZ={0.3} phase={1.3}>
        <Spin speed={1.1}>
          <mesh geometry={G.dodeca} material={std('#4d8dff')} scale={0.38} raycast={noRaycast} />
        </Spin>
      </Orbit>

      {/* little moon */}
      <Orbit radius={R * 2.35} speed={0.07} tilt={0.3} phase={2.6}>
        <mesh geometry={G.ico1} material={std('#d9dde5')} scale={1.05} raycast={noRaycast} />
      </Orbit>
    </>
  );
}

export function IdentityPlanet() {
  return <PlanetShell id="identity">{(ctx) => <IdentityDecor {...ctx} />}</PlanetShell>;
}
