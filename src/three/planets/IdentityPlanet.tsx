import { Billboard } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { CanvasTexture, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { anchorOf } from '../../data/anchors';
import { profile } from '../../data/resume';
import { G, glow, noRaycast, std } from '../kit';
import { Bob, OnSurface, Orbit, scatter, Spin, SurfaceInstances } from './decor';
import { PlanetShell, type PlanetCtx } from './PlanetShell';

function useNameTexture(text: string) {
  const { tex, canvas } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 256;
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return { tex: t, canvas: c };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const draw = () => {
      if (cancelled) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = '700 132px "Outfit Variable", "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '10px';
      ctx.shadowColor = 'rgba(45, 226, 230, 0.95)';
      ctx.shadowBlur = 28;
      ctx.fillStyle = '#e9fdff';
      ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6);
      ctx.shadowBlur = 0;
      ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6);
      tex.needsUpdate = true;
    };
    draw();
    document.fonts?.load('700 132px "Outfit Variable"').then(draw, draw);
    return () => {
      cancelled = true;
    };
  }, [canvas, tex, text]);

  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

const plateGeo = new PlaneGeometry(5.6, 1.4);

function IdentityDecor({ R, body }: PlanetCtx) {
  const monument = anchorOf('identity', 'monument');
  const nameTex = useNameTexture(profile.name.toUpperCase());
  const plateMat = useMemo(
    () => new MeshBasicMaterial({ map: nameTex, transparent: true, toneMapped: false, depthWrite: false, color: '#ffffff' }),
    [nameTex],
  );
  useEffect(() => {
    plateMat.color.setScalar(1.8);
  }, [plateMat]);

  const trees = useMemo(
    () => scatter(body, 5, 26, { land: true, avoid: [monument.pos], avoidAngle: 0.42, sMin: 0.55, sMax: 1.1 }),
    [body, monument.pos],
  );
  const crystals = useMemo(
    () => scatter(body, 9, 12, { land: true, avoid: [monument.pos], avoidAngle: 0.42, sMin: 0.5, sMax: 0.9 }),
    [body, monument.pos],
  );

  return (
    <>
      <OnSurface body={body} at={monument.pos}>
        <mesh geometry={G.hex} material={std('#e3ecff')} scale={[1.35, 0.3, 1.35]} position-y={0.15} raycast={noRaycast} />
        <mesh geometry={G.hex} material={std('#bccbff')} scale={[1.0, 0.42, 1.0]} position-y={0.5} raycast={noRaycast} />
        <mesh geometry={G.hex} material={glow('#2de2e6', 2)} scale={[1.03, 0.05, 1.03]} position-y={0.73} raycast={noRaycast} />
        <Bob amp={0.18} speed={1.3} position-y={2.45}>
          <Spin speed={0.55}>
            <mesh
              geometry={G.oct}
              material={std('#8ff6ff', { emissive: '#2de2e6', ei: 1.5, rough: 0.25, metal: 0.1 })}
              scale={[0.66, 1.6, 0.66]}
              raycast={noRaycast}
            />
          </Spin>
          <Spin speed={-0.8}>
            <group rotation-x={1.15}>
              <mesh geometry={G.torusThin} material={glow('#4d8dff', 2.6)} scale={1.3} raycast={noRaycast} />
            </group>
          </Spin>
          <Spin speed={0.6}>
            <group rotation-z={1.0}>
              <mesh geometry={G.torusThin} material={glow('#b69cff', 2.4)} scale={1.55} raycast={noRaycast} />
            </group>
          </Spin>
        </Bob>
        <Billboard position-y={5.3}>
          <mesh geometry={plateGeo} material={plateMat} raycast={noRaycast} />
        </Billboard>
      </OnSurface>

      {/* turquoise crystal trees */}
      <SurfaceInstances body={body} items={trees} geometry={G.cyl6} material={std('#5c6bc0')} size={[0.07, 0.4, 0.07]} offset={0.18} />
      <SurfaceInstances
        body={body}
        items={trees}
        geometry={G.cone6}
        material={std('#ffffff')}
        size={[0.34, 0.85, 0.34]}
        offset={0.75}
        tint={['#2de2e6', '#4cc9ff', '#7cf0d8', '#3d8bff']}
      />
      <SurfaceInstances
        body={body}
        items={crystals}
        geometry={G.oct}
        material={std('#ffffff', { emissive: '#2de2e6', ei: 0.6, rough: 0.3 })}
        size={[0.22, 0.55, 0.22]}
        offset={0.3}
        tint={['#b69cff', '#ffffff', '#8fd8ff']}
      />

      {/* floating geometric structures */}
      <Orbit radius={R * 1.62} speed={0.16} tilt={0.35} phase={0.4}>
        <Spin speed={0.9}>
          <mesh geometry={G.oct} material={std('#b69cff')} scale={0.55} raycast={noRaycast} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 1.78} speed={0.12} tilt={-0.25} tiltZ={0.2} phase={2.1}>
        <Spin speed={-0.7} axis="x">
          <mesh geometry={G.tet} material={std('#ff8fc7')} scale={0.6} raycast={noRaycast} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 1.7} speed={0.14} tilt={0.15} tiltZ={-0.35} phase={3.8}>
        <Spin speed={0.6} axis="z">
          <mesh geometry={G.box} material={std('#7cf0c8')} scale={0.55} raycast={noRaycast} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 1.9} speed={0.1} tilt={-0.4} phase={5.0}>
        <Spin speed={0.8}>
          <mesh geometry={G.torus} material={std('#ffb199')} scale={0.42} raycast={noRaycast} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 1.55} speed={0.18} tilt={0.55} tiltZ={0.3} phase={1.3}>
        <Spin speed={1.1}>
          <mesh geometry={G.dodeca} material={std('#ffd166')} scale={0.38} raycast={noRaycast} />
        </Spin>
      </Orbit>

      {/* little moon */}
      <Orbit radius={R * 2.35} speed={0.07} tilt={0.3} phase={2.6}>
        <mesh geometry={G.ico1} material={std('#d7e4ff')} scale={1.05} raycast={noRaycast} />
      </Orbit>
    </>
  );
}

export function IdentityPlanet() {
  return <PlanetShell id="identity">{(ctx) => <IdentityDecor {...ctx} />}</PlanetShell>;
}

