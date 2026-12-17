import { lazy, Suspense, useEffect, useState } from 'react';
import { setState, useStore } from './state/store';
import { useKeyboardControls } from './systems/keyboard';
import { ClassicResume } from './ui/ClassicResume';
import { GalaxyMap } from './ui/GalaxyMap';
import { HUD } from './ui/HUD';
import { IntroOverlay } from './ui/IntroOverlay';
import { Announcer, SceneBoundary, SkipLink, Toast } from './ui/Misc';
import { MobileControls } from './ui/MobileControls';
import { PlanetPanel } from './ui/PlanetPanel';
import { TopNav } from './ui/TopNav';
import { Tutorial } from './ui/Tutorial';
import { WorldLabels } from './ui/WorldLabels';

const Experience = lazy(() => import('./three/Experience'));

function hasWebGL2() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

function useDocumentSync() {
  const lang = useStore((s) => s.lang);
  const reduced = useStore((s) => s.reducedMotion);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = lang === 'fr' ? 'Kader Mehri — Design Support Engineer · Univers 3D' : 'Kader Mehri — Design Support Engineer · 3D Universe';
  }, [lang]);
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduced);
  }, [reduced]);
}

export default function App() {
  useKeyboardControls();
  useDocumentSync();
  const [webgl] = useState(hasWebGL2);
  const failed = useStore((s) => s.sceneFailed);
  const classicOpen = useStore((s) => s.classic.open);

  if (!webgl) return <ClassicResume fallback="nowebgl" />;
  if (failed) return <ClassicResume fallback="crashed" />;

  return (
    <>
      <SkipLink />
      <SceneBoundary onError={() => setState({ sceneFailed: true })}>
        <Suspense fallback={null}>
          <Experience />
        </Suspense>
      </SceneBoundary>
      <WorldLabels />
      <HUD />
      <Tutorial />
      <MobileControls />
      <IntroOverlay />
      <PlanetPanel />
      <TopNav />
      <GalaxyMap />
      {classicOpen && <ClassicResume />}
      <Toast />
      <Announcer />
    </>
  );
}
