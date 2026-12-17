import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { NeutralToneMapping, type PerspectiveCamera } from 'three';
import { getState, setState, showToast, useStore } from '../state/store';
import { ui } from '../data/ui';
import { Core } from './Core';
import { Effects } from './Effects';
import { Asteroids, DistantPlanets, HomeDock, Lights, OrbitRings, RouteCrumbs, SpaceDust } from './Environment';
import { Planets } from './Planets';
import { baseFov } from '../systems/frames';
import { CameraRig, FlightLoop, PointerControls, ScreenProjector } from './Rig';
import { Sky } from './Sky';
import { Spaceship } from './Spaceship';
import { Starfield } from './Starfield';

/** Compile every shader up front, then tell the UI that the universe is ready. */
function SceneReady() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let cancelled = false;
    const done = () => {
      if (cancelled) return;
      requestAnimationFrame(() => requestAnimationFrame(() => !cancelled && setState({ sceneReady: true })));
    };
    gl.compileAsync(scene, camera).then(done, done);
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera]);
  return null;
}

/** If the GPU drops the context, fall back to the classic resume instead of a frozen canvas. */
function ContextGuard() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      setState({ sceneFailed: true });
    };
    el.addEventListener('webglcontextlost', lost);
    return () => el.removeEventListener('webglcontextlost', lost);
  }, [gl]);
  return null;
}

export default function Experience() {
  const quality = useStore((s) => s.quality);
  const paused = useStore((s) => s.classic.open);
  const high = quality === 'high';

  return (
    <Canvas
      style={{ position: 'fixed', inset: 0, touchAction: 'none' }}
      dpr={high ? [1, 2] : [1, 1.25]}
      gl={{ antialias: !high, powerPreference: 'high-performance', stencil: false, alpha: false }}
      camera={{ fov: baseFov(window.innerWidth / window.innerHeight), near: 0.1, far: 3200, position: [188, 108, 135] }}
      onCreated={({ gl, camera }) => {
        gl.toneMapping = NeutralToneMapping;
        gl.toneMappingExposure = 1;
        gl.setClearColor('#0d1240');
        (camera as PerspectiveCamera).lookAt(0, -10, 0);
      }}
      frameloop={paused ? 'never' : 'always'}
      aria-hidden
    >
      <Sky size={high ? 1024 : 512} />
      <Starfield count={high ? 3400 : 1800} />
      <Lights />
      <Core />
      <OrbitRings />
      <DistantPlanets />
      <Asteroids />
      <HomeDock />
      <Planets />
      <Spaceship />
      <RouteCrumbs />
      <SpaceDust count={high ? 320 : 160} />

      <FlightLoop />
      <CameraRig />
      <PointerControls />
      <ScreenProjector />

      {high && <Effects />}
      <SceneReady />
      <ContextGuard />
      <PerformanceMonitor
        flipflops={2}
        onDecline={() => {
          if (getState().quality === 'high') {
            setState({ quality: 'low' });
            showToast(ui.toast.lowQuality[getState().lang]);
          }
        }}
      />
    </Canvas>
  );
}
