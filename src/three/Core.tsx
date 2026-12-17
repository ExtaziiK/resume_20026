import { Billboard } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  IcosahedronGeometry,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';
import { CORE } from '../data/planets';
import { mulberry32 } from '../lib/math';
import { noRaycast, Spin } from './kit';
import { CORONA_FRAG, FLAME_VERT } from './shaders';

/** The central star: a warm-white low-poly sun that lights the whole system. */
export function Core() {
  const geo = useMemo(() => {
    const g = new IcosahedronGeometry(CORE.radius, 2);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const rnd = mulberry32(3);
    const palette = ['#fffaf2', '#fff2de', '#ffe9cc'].map((h) => new Color(h));
    for (let f = 0; f < pos.count; f += 3) {
      const c = palette[Math.floor(rnd() * palette.length)];
      for (let k = 0; k < 3; k++) colors.set([c.r, c.g, c.b], (f + k) * 3);
    }
    g.setAttribute('color', new BufferAttribute(colors, 3));
    return g;
  }, []);
  const bodyMat = useMemo(() => new MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new Color(1.5, 1.5, 1.5) }), []);
  const corona = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uInner: { value: new Color('#fff3df').multiplyScalar(1.7) }, uOuter: { value: new Color('#ffd9ad').multiplyScalar(0.55) }, uTime: { value: 0 } },
        vertexShader: FLAME_VERT,
        fragmentShader: CORONA_FRAG,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );
  const plane = useMemo(() => new PlaneGeometry(CORE.radius * 6.2, CORE.radius * 6.2), []);
  useFrame((state) => {
    corona.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group>
      <Spin speed={0.04}>
        <mesh geometry={geo} material={bodyMat} raycast={noRaycast} />
      </Spin>
      <Billboard>
        <mesh geometry={plane} material={corona} raycast={noRaycast} renderOrder={-1} />
      </Billboard>
      <pointLight intensity={2.5} decay={0} distance={0} color="#fff5ea" />
    </group>
  );
}
