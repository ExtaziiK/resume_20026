import { useEffect, useRef, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { ui } from '../data/ui';
import { ship } from '../state/runtime';
import { getState, setState, useStore } from '../state/store';
import { endTutorial } from '../systems/director';
import { blurOnMouse, useIsMobile, useKeyLabels, useT } from './hooks';
import { IconClose } from './icons';

const STEPS = 3;

function K({ children }: { children: ReactNode }) {
  return <kbd className="keycap mx-0.5">{children}</kbd>;
}

/** Three one-line tips on the first flight; each advances on its own when done. */
export function Tutorial() {
  const t = useT();
  const k = useKeyLabels();
  const { step, phase, mapOpen, classicOpen, isTouch } = useStore(
    useShallow((s) => ({ step: s.tutorial, phase: s.phase, mapOpen: s.mapOpen, classicOpen: s.classic.open, isTouch: s.isTouch })),
  );
  const isMobile = useIsMobile();
  const base = useRef(0);

  useEffect(() => {
    if (step === null) return;
    base.current = ship.traveled;
  }, [step]);

  useEffect(() => {
    if (step === null) return;
    const id = setInterval(() => {
      const s = getState();
      if (s.tutorial === null) return;
      if (s.tutorial === 0 && ship.traveled - base.current > 45) setState({ tutorial: 1 });
      else if (s.tutorial <= 1 && s.phase === 'landed') setState({ tutorial: 2 });
    }, 200);
    return () => clearInterval(id);
  }, [step]);

  // Only while flying: never on top of the intro, a planet panel or the map.
  if (step === null || mapOpen || classicOpen || phase !== 'flying') return null;
  const last = step >= STEPS - 1;

  let body: ReactNode;
  if (isTouch) body = t(step === 0 ? ui.tutorial.touch.move : step === 1 ? ui.tutorial.touch.land : ui.tutorial.touch.tour);
  else if (step === 0)
    body = (
      <>
        <K>{k.KeyW}</K>
        <K>{k.KeyA}</K>
        <K>{k.KeyS}</K>
        <K>{k.KeyD}</K> {t(ui.tutorial.toFly)} <span className="mx-1.5 text-[#5d6472]">·</span> <K>{t(ui.hud.keys.space)}</K> {t(ui.tutorial.toBoost)}
      </>
    );
  else if (step === 1)
    body = (
      <>
        {t(ui.tutorial.near)} <K>{k.KeyE}</K> {t(ui.tutorial.toLand)}
      </>
    );
  else
    body = (
      <>
        {t(ui.tutorial.prefer)} <K>{k.KeyT}</K> {t(ui.hud.keys.tour)} <span className="mx-1.5 text-[#5d6472]">·</span> <K>{k.KeyM}</K> {t(ui.hud.keys.map)}
      </>
    );

  return (
    <div
      className={`no-print pointer-events-none fixed inset-x-0 z-[15] flex justify-center px-3 ${isMobile ? 'top-[166px]' : 'top-[84px]'}`}
      role="status"
      aria-live="polite"
    >
      <div key={step} className="glass rise pointer-events-auto flex max-w-full items-center gap-3 rounded-xl py-1.5 pl-4 pr-1.5 text-[13px] text-[#c3c9d3]">
        <span className="text-[11px] font-semibold tabular-nums text-[#808897]">
          {step + 1}/{STEPS}
        </span>
        <p className="min-w-0 leading-relaxed">{body}</p>
        <button
          type="button"
          className="btn btn-soft btn-sm shrink-0"
          onClick={(e) => {
            blurOnMouse(e);
            if (last) endTutorial();
            else setState({ tutorial: step + 1 });
          }}
        >
          {last ? t(ui.tutorial.done) : t(ui.tutorial.next)}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon shrink-0 !p-1.5"
          aria-label={t(ui.tutorial.close)}
          title={t(ui.tutorial.close)}
          onClick={(e) => {
            blurOnMouse(e);
            endTutorial();
          }}
        >
          <IconClose size={14} />
        </button>
      </div>
    </div>
  );
}
