import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CanvasTexture, CylinderGeometry, FrontSide, Mesh, MeshBasicMaterial, PerspectiveCamera, SRGBColorSpace, Vector3, Vector4 } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { PLANET_BY_ID } from '../../data/planets';
import type { PlanetId } from '../../data/types';
import { damp } from '../../lib/math';
import { ship, world } from '../../state/runtime';
import { getState, useStore } from '../../state/store';
import { noRaycast } from '../kit';

/** Ring radius and band height, in planet radii. */
const RING = 1.52;
const BAND = 0.42;
/** Turn speed in rad/s; the front of the ring drifts to the left, like a ticker. */
const SPEED = 0.085;
const FONT = '"Inter Variable", "Inter", ui-sans-serif, system-ui, sans-serif';

/** Half the ship's wingspan, in world units: the text clears this much round it. */
const SHIP_CLEAR = 2.1;

// The letters never cover the ship: where the band passes in front of it,
// they fade out in a soft disc round the ship's screen position. One set of
// uniforms is shared by every ring.
const shipUniform = { value: new Vector4(0, 0, -1e6, 0.1) }; // ndc x, y; view depth; clear radius (ndc-y units)
const aspectUniform = { value: 1 };
const _ship = new Vector3();

function updateShipUniform(camera: PerspectiveCamera) {
  _ship.copy(ship.pos).applyMatrix4(camera.matrixWorldInverse);
  const depth = -_ship.z;
  if (depth < 0.5) {
    shipUniform.value.set(0, 0, -1e6, 0.1);
    return;
  }
  _ship.copy(ship.pos).project(camera);
  const radius = SHIP_CLEAR / (depth * Math.tan((camera.fov * Math.PI) / 360));
  shipUniform.value.set(_ship.x, _ship.y, depth, Math.max(0.02, radius));
  aspectUniform.value = camera.aspect;
}

function clearShip(shader: WebGLProgramParametersWithUniforms) {
  shader.uniforms.uKmShip = shipUniform;
  shader.uniforms.uKmAspect = aspectUniform;
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'varying vec4 vKmClip;\nvarying float vKmDepth;\nvoid main() {')
    .replace('#include <project_vertex>', '#include <project_vertex>\n  vKmClip = gl_Position;\n  vKmDepth = -mvPosition.z;');
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', 'uniform vec4 uKmShip;\nuniform float uKmAspect;\nvarying vec4 vKmClip;\nvarying float vKmDepth;\nvoid main() {')
    .replace(
      '#include <alphamap_fragment>',
      [
        '#include <alphamap_fragment>',
        '  {',
        '    vec2 kmOff = (vKmClip.xy / vKmClip.w - uKmShip.xy) * vec2(uKmAspect, 1.0);',
        '    float kmClear = smoothstep(uKmShip.w * 0.7, uKmShip.w * 1.25, length(kmOff));',
        '    // only where the band is in front of the ship (or passing through it)',
        `    float kmFront = step(vKmDepth, uKmShip.z + ${SHIP_CLEAR.toFixed(1)});`,
        '    diffuseColor.a *= mix(1.0, kmClear, kmFront);',
        '  }',
      ].join('\n'),
    );
}

let fontsReady: Promise<unknown> | null = null;
function whenFontsReady() {
  fontsReady ??= document.fonts ? document.fonts.load(`600 64px ${FONT}`).catch(() => undefined) : Promise.resolve();
  return fontsReady;
}

/**
 * Paints the name round the band: as many evenly spaced copies as fit (at
 * least two, so one is always passing in front), separated by small dots.
 * The canvas has the band's circumference : height ratio, so letters keep
 * their shape once wrapped round the cylinder.
 */
function paintRing(label: string, heightPx: number) {
  const ratio = (2 * Math.PI * RING) / BAND;
  const H = heightPx;
  const logicalW = H * ratio;
  const W = Math.min(4096, Math.round(logicalW));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  if (!g) return canvas;
  g.scale(W / logicalW, 1);

  const chars = [...label];
  const widthAt = (size: number) => {
    g.font = `600 ${size}px ${FONT}`;
    const track = size * 0.1;
    return chars.reduce((w, ch) => w + g.measureText(ch).width + track, -track);
  };
  const gapFor = (size: number) => size * 1.5;
  let size = H * 0.74;
  let wordW = widthAt(size);
  const minCopies = 2;
  if (minCopies * (wordW + gapFor(size)) > logicalW) {
    size *= logicalW / (minCopies * (wordW + gapFor(size)));
    wordW = widthAt(size);
  }
  const copies = Math.max(minCopies, Math.floor(logicalW / (wordW + gapFor(size))));
  const slot = logicalW / copies;

  g.font = `600 ${size}px ${FONT}`;
  const capH = g.measureText('H').actualBoundingBoxAscent || size * 0.727;
  const baseline = H / 2 + capH / 2;
  const track = size * 0.1;
  g.fillStyle = '#ffffff';
  g.shadowColor = 'rgba(4, 5, 9, 0.65)';
  g.shadowBlur = Math.max(2, size * 0.12);

  for (let k = 0; k < copies; k++) {
    let x = k * slot + (slot - wordW) / 2;
    for (const ch of chars) {
      g.fillText(ch, x, baseline);
      x += g.measureText(ch).width + track;
    }
  }
  // Separator dots on the slot boundaries; the one on the seam is drawn at both ends.
  g.globalAlpha = 0.55;
  const dot = Math.max(1.5, size * 0.065);
  for (let k = 0; k <= copies; k++) {
    g.beginPath();
    g.arc(k * slot, H / 2, dot, 0, Math.PI * 2);
    g.fill();
  }
  return canvas;
}

/** The planet's name in big letters, wrapped round its equator and slowly turning. */
export function NameRing({ id, R }: { id: PlanetId; R: number }) {
  const ref = useRef<Mesh>(null!);
  const lang = useStore((s) => s.lang);
  const low = useStore((s) => s.quality === 'low');
  const maxAniso = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  const [fontTick, setFontTick] = useState(0);
  const p = PLANET_BY_ID[id];
  const label = p.short[lang].toUpperCase();
  const phase = p.order * 1.37;

  useEffect(() => {
    let alive = true;
    void whenFontsReady().then(() => alive && setFontTick((t) => t + 1));
    return () => {
      alive = false;
    };
  }, []);

  const geometry = useMemo(() => new CylinderGeometry(R * RING, R * RING, R * BAND, 144, 1, true), [R]);
  const material = useMemo(() => {
    const m = new MeshBasicMaterial({ color: '#eef1f6', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: FrontSide });
    m.onBeforeCompile = clearShip;
    m.customProgramCacheKey = () => 'km-name-ring';
    return m;
  }, []);
  const texture = useMemo(() => {
    const t = new CanvasTexture(paintRing(label, low ? 80 : 128));
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    return t;
    // fontTick: repaint once the web font has loaded
  }, [label, low, maxAniso, fontTick]);

  useEffect(() => {
    material.map = texture;
    material.needsUpdate = true;
    return () => texture.dispose();
  }, [material, texture]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const alpha = useRef(0);
  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    updateShipUniform(state.camera as PerspectiveCamera);
    const s = getState();
    // Hidden while landed here: the information panel carries the name then.
    const here = s.active === id && (s.phase === 'landing' || s.phase === 'landed' || s.phase === 'takingOff');
    const target = here ? 0 : s.focused === id || s.autopilot === id ? 1 : 0.8;
    alpha.current = damp(alpha.current, target, here ? 6 : 2.2, dt);
    material.opacity = alpha.current;
    const m = ref.current;
    m.visible = alpha.current > 0.01;
    m.rotation.y = phase - world.anim * SPEED;
  });

  return <mesh ref={ref} geometry={geometry} material={material} renderOrder={5} raycast={noRaycast} />;
}
