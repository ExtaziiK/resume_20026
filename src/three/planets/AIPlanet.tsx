import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  InstancedMesh,
  LineBasicMaterial,
  Matrix4,
  MeshBasicMaterial,
  Vector3,
} from 'three';
import { anchorOf } from '../../data/anchors';
import { mulberry32 } from '../../lib/math';
import { world } from '../../state/runtime';
import { G, gearGeometry, glow, noRaycast, std } from '../kit';
import { Blink, Bob, FlowArc, OnSurface, Orbit, scatter, Spin, SurfaceInstances } from './decor';
import { PlanetShell, type PlanetCtx } from './PlanetShell';
import { planetTone } from '../../data/planets';

/** Every colour on this planet is a shade of its hue (see data/palette.ts). */
const C = planetTone('ai');

const gearBig = gearGeometry(12, 0.9, 0.76, 0.26, 0.26);
const gearSmall = gearGeometry(8, 0.52, 0.42, 0.14, 0.24);
const gearOrbit = gearGeometry(10, 0.7, 0.58, 0.22, 0.22);

const wireMat = new MeshBasicMaterial({
  color: new Color(C('#c9a7ff')).multiplyScalar(1.6),
  wireframe: true,
  transparent: true,
  opacity: 0.75,
  toneMapped: false,
});

function NeuralNetwork({ R }: { R: number }) {
  const { nodes, links, linkGeo } = useMemo(() => {
    const rnd = mulberry32(31);
    const pts: Vector3[] = [];
    let guard = 0;
    while (pts.length < 26 && guard++ < 2000) {
      const d = new Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
      if (d.lengthSq() > 1 || d.lengthSq() < 0.05) continue;
      d.normalize();
      if (d.y > 0.8) continue; // keep the polar landing corridor clear
      pts.push(d.multiplyScalar(R * (1.42 + rnd() * 0.22)));
    }
    const seen = new Set<string>();
    const pairs: [number, number][] = [];
    pts.forEach((a, i) => {
      const order = pts
        .map((b, j) => [j, a.distanceTo(b)] as const)
        .filter(([j]) => j !== i)
        .sort((x, y) => x[1] - y[1]);
      for (let k = 0; k < 2; k++) {
        const j = order[k][0];
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!seen.has(key)) {
          seen.add(key);
          pairs.push([Math.min(i, j), Math.max(i, j)]);
        }
      }
    });
    const pos: number[] = [];
    const col: number[] = [];
    const a = new Color(C('#ff6fb5')).multiplyScalar(1.4);
    const b = new Color(C('#8fe9ff')).multiplyScalar(1.4);
    for (const [i, j] of pairs) {
      pos.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
      col.push(a.r, a.g, a.b, b.r, b.g, b.b);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(col, 3));
    return { nodes: pts, links: pairs, linkGeo: g };
  }, [R]);

  const linkMat = useMemo(
    () => new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
    [],
  );
  const nodeRef = useRef<InstancedMesh>(null!);
  const pulseRef = useRef<InstancedMesh>(null!);
  const PULSES = 34;
  const pulseData = useMemo(() => {
    const rnd = mulberry32(8);
    return Array.from({ length: PULSES }, (_, i) => ({ link: i % links.length, speed: 0.35 + rnd() * 0.5, off: rnd(), dir: rnd() < 0.5 }));
  }, [links.length]);

  useLayoutEffect(() => {
    const m = new Matrix4();
    const c = new Color();
    nodes.forEach((p, i) => {
      const s = 0.16 + (i % 3) * 0.05;
      m.makeScale(s, s, s).setPosition(p);
      nodeRef.current.setMatrixAt(i, m);
      nodeRef.current.setColorAt(i, c.set(i % 2 ? C('#ff8fd0') : C('#b69cff')));
    });
    nodeRef.current.instanceMatrix.needsUpdate = true;
    if (nodeRef.current.instanceColor) nodeRef.current.instanceColor.needsUpdate = true;
  }, [nodes]);

  const m = useMemo(() => new Matrix4(), []);
  const p = useMemo(() => new Vector3(), []);
  useFrame(() => {
    for (let i = 0; i < PULSES; i++) {
      const d = pulseData[i];
      const [a, b] = links[d.link];
      let t = (world.anim * d.speed + d.off) % 1;
      if (d.dir) t = 1 - t;
      p.lerpVectors(nodes[a], nodes[b], t);
      const s = 0.09 * Math.sin(Math.PI * t) + 0.02;
      m.makeScale(s, s, s).setPosition(p);
      pulseRef.current.setMatrixAt(i, m);
    }
    pulseRef.current.instanceMatrix.needsUpdate = true;
  });

  const nodeMat = useMemo(() => new MeshBasicMaterial({ color: new Color(2.4, 2.4, 2.4), toneMapped: false }), []);
  return (
    <Spin speed={0.035}>
      <instancedMesh ref={nodeRef} args={[G.ico0, nodeMat, nodes.length]} raycast={noRaycast} />
      <lineSegments geometry={linkGeo} material={linkMat} raycast={noRaycast} />
      <instancedMesh ref={pulseRef} args={[G.ico0, glow(C('#ffffff'), 3), PULSES]} frustumCulled={false} raycast={noRaycast} />
    </Spin>
  );
}

function AIDecor({ R, body }: PlanetCtx) {
  const ai = anchorOf('ai', 'ai');
  const auto = anchorOf('ai', 'automation');
  const eng = anchorOf('ai', 'engineering');
  const top = (v: Vector3, h: number) => v.clone().normalize().multiplyScalar(body.surfaceRadius(v.clone().normalize()) + h);
  const tops = useMemo(() => [top(ai.pos, 2.1), top(auto.pos, 2.0), top(eng.pos, 2.4)], [body]); // eslint-disable-line react-hooks/exhaustive-deps
  const shards = useMemo(
    () => scatter(body, 13, 18, { avoid: [ai.pos, auto.pos, eng.pos], avoidAngle: 0.45, sMin: 0.5, sMax: 1.0 }),
    [body, ai.pos, auto.pos, eng.pos],
  );

  return (
    <>
      <NeuralNetwork R={R} />

      {/* AI hub — generative AI core */}
      <OnSurface body={body} at={ai.pos}>
        <mesh geometry={G.hex} material={std(C('#efe6ff'))} scale={[0.95, 0.4, 0.95]} position-y={0.2} raycast={noRaycast} />
        <mesh geometry={G.hex} material={glow(C('#ff6fb5'), 2.2)} scale={[0.98, 0.05, 0.98]} position-y={0.42} raycast={noRaycast} />
        <Bob amp={0.16} speed={1.4} position-y={1.75}>
          <Spin speed={0.5}>
            <mesh geometry={G.dodeca} material={std(C('#ffb3e2'), { emissive: C('#ff6fb5'), ei: 1.5, rough: 0.3 })} scale={0.6} raycast={noRaycast} />
          </Spin>
          <Spin speed={-0.32} axis="x">
            <mesh geometry={G.ico1} material={wireMat} scale={1.02} raycast={noRaycast} />
          </Spin>
        </Bob>
      </OnSurface>

      {/* Automation hub — meshing gears */}
      <OnSurface body={body} at={auto.pos} spin={0.3}>
        <mesh geometry={G.box} material={std(C('#f6efff'))} scale={[1.7, 0.36, 0.9]} position-y={0.18} raycast={noRaycast} />
        <mesh geometry={G.box} material={glow(C('#ffb347'), 2.2)} scale={[1.72, 0.05, 0.92]} position-y={0.38} raycast={noRaycast} />
        <group position={[-0.35, 1.38, 0]}>
          <Spin speed={0.8} axis="z">
            <mesh geometry={gearBig} material={std(C('#ffb347'), { metal: 0.3, rough: 0.45 })} raycast={noRaycast} />
          </Spin>
        </group>
        <group position={[0.93, 0.98, 0.04]}>
          <Spin speed={-1.2} axis="z" rotation-z={0.2}>
            <mesh geometry={gearSmall} material={std(C('#ff6fb5'), { metal: 0.3, rough: 0.45 })} raycast={noRaycast} />
          </Spin>
        </group>
      </OnSurface>

      {/* Engineering hub — tower with dish */}
      <OnSurface body={body} at={eng.pos}>
        <mesh geometry={G.box} material={std(C('#eef4ff'))} scale={[0.9, 0.7, 0.9]} position-y={0.35} raycast={noRaycast} />
        <mesh geometry={G.box} material={std(C('#d8e4ff'))} scale={[0.6, 0.8, 0.6]} position-y={1.1} raycast={noRaycast} />
        <mesh geometry={G.box} material={glow(C('#2de2e6'), 2.4)} scale={[0.62, 0.06, 0.62]} position-y={0.9} raycast={noRaycast} />
        <mesh geometry={G.cone4} material={std(C('#a9c4ff'))} scale={[0.42, 0.6, 0.42]} position-y={1.8} raycast={noRaycast} />
        <Blink color={C('#2de2e6')} position-y={2.2} size={0.1} speed={2.2} />
      </OnSurface>

      {/* data streams between AI, automation and engineering */}
      <FlowArc from={tops[0]} to={tops[1]} color={C('#ff6fb5')} lift={1.25} packets={4} speed={0.3} />
      <FlowArc from={tops[1]} to={tops[2]} color={C('#ffb347')} lift={1.25} packets={4} speed={0.34} />
      <FlowArc from={tops[2]} to={tops[0]} color={C('#2de2e6')} lift={1.3} packets={4} speed={0.27} />

      {/* violet crystal shards */}
      <SurfaceInstances
        body={body}
        items={shards}
        geometry={G.tet}
        material={std(C('#ffffff'), { emissive: C('#8f6bff'), ei: 0.5 })}
        size={[0.35, 0.5, 0.35]}
        offset={0.18}
        tint={[C('#c9a7ff'), C('#ff9bd6'), C('#8fb8ff')]}
      />

      {/* floating mechanical structures */}
      <Orbit radius={R * 2.0} speed={0.11} tilt={0.42} phase={1}>
        <Spin speed={1.1} axis="z">
          <mesh geometry={gearOrbit} material={std(C('#d6c3ff'), { metal: 0.35, rough: 0.4 })} raycast={noRaycast} />
        </Spin>
      </Orbit>
      <Orbit radius={R * 2.2} speed={-0.08} tilt={-0.3} tiltZ={0.25} phase={3.6}>
        <Spin speed={-0.9} axis="x">
          <mesh geometry={gearOrbit} material={std(C('#ffc2e4'), { metal: 0.35, rough: 0.4 })} scale={0.8} raycast={noRaycast} />
        </Spin>
      </Orbit>

      {/* thin halo ring */}
      <group rotation={[Math.PI / 2 + 0.32, 0, 0.18]}>
        <Spin speed={0.08} axis="z">
          <mesh geometry={G.torusThin} material={glow(C('#ff8fd0'), 1.6, { additive: true, opacity: 0.7 })} scale={R * 1.78} raycast={noRaycast} />
        </Spin>
      </group>
    </>
  );
}

export function AIPlanet() {
  return <PlanetShell id="ai">{(ctx) => <AIDecor {...ctx} />}</PlanetShell>;
}
