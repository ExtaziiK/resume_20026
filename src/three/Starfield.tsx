import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, ShaderMaterial } from 'three';
import { mulberry32 } from '../lib/math';
import { getState } from '../state/store';
import { STAR_FRAG, STAR_VERT } from './shaders';

// white, blue-white and the odd warm-white star: no coloured stars
const TINTS = ['#ffffff', '#ffffff', '#ffffff', '#eef2ff', '#dfe7ff', '#fff5e8'];

function makeStars(count: number, seed: number, sizeMin: number, sizeMax: number, radius: number) {
  const rnd = mulberry32(seed);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const c = new Color();
  for (let i = 0; i < count; i++) {
    const u = rnd() * 2 - 1;
    const th = rnd() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    pos.set([Math.cos(th) * s * radius, u * radius, Math.sin(th) * s * radius], i * 3);
    c.set(TINTS[Math.floor(rnd() * TINTS.length)]);
    const b = 0.55 + rnd() * 0.6;
    col.set([c.r * b, c.g * b, c.b * b], i * 3);
    size[i] = sizeMin + rnd() ** 3 * (sizeMax - sizeMin);
    phase[i] = rnd();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('aColor', new BufferAttribute(col, 3));
  g.setAttribute('aSize', new BufferAttribute(size, 1));
  g.setAttribute('aPhase', new BufferAttribute(phase, 1));
  return g;
}

function starMaterial(flare: number, pixelRatio: number) {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio }, uTwinkle: { value: 1 }, uFlare: { value: flare } },
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

/** Two layers of stars that follow the camera (they read as infinitely far). */
export function Starfield({ count = 3200 }: { count?: number }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const group = useRef<Group>(null!);
  const { small, bright, matSmall, matBright } = useMemo(() => {
    return {
      small: makeStars(count, 5, 1.1, 3.2, 1600),
      bright: makeStars(Math.round(count / 40), 9, 5, 11, 1580),
      matSmall: starMaterial(0, dpr),
      matBright: starMaterial(1, dpr),
    };
  }, [count, dpr]);

  useFrame((state) => {
    group.current.position.copy(state.camera.position);
    const tw = getState().reducedMotion ? 0 : 1;
    for (const m of [matSmall, matBright]) {
      m.uniforms.uTime.value = state.clock.elapsedTime;
      m.uniforms.uTwinkle.value = tw;
    }
  });

  return (
    <group ref={group}>
      <points geometry={small} material={matSmall} frustumCulled={false} />
      <points geometry={bright} material={matBright} frustumCulled={false} />
    </group>
  );
}
