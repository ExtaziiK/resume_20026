import { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { fmt, ui } from '../data/ui';
import { ship } from '../state/runtime';
import { getState, setState, useStore } from '../state/store';
import { endTutorial } from '../systems/director';
import { blurOnMouse, useIsMobile, useT } from './hooks';
import { IconSparkle } from './icons';

const STEPS = ['move', 'approach', 'explore', 'back', 'tour'] as const;

/** Five short, self-advancing tips shown on the first flight. */
export function Tutorial() {
  const t = useT();
  const { step, phase, mapOpen, classicOpen, isTouch } = useStore(
    useShallow((s) => ({ step: s.tutorial, phase: s.phase, mapOpen: s.mapOpen, classicOpen: s.classic.open, isTouch: s.isTouch })),
  );
  const isMobile = useIsMobile();
  const base = useRef(0);
  const wasLanded = useRef(false);

  useEffect(() => {
    if (step === null) return;
    base.current = ship.traveled;
    wasLanded.current = getState().phase === 'landed';
  }, [step]);

  useEffect(() => {
    if (step === null) return;
    const id = setInterval(() => {
      const s = getState();
      if (s.tutorial === null) return;
      const cur = s.tutorial;
      const next = (n: number) => setState({ tutorial: n });
      if (s.phase === 'landed') wasLanded.current = true;
      if (cur <= 2 && s.phase === 'landed') return next(3);
      if (cur === 0 && ship.traveled - base.current > 45) return next(1);
      if (cur === 1 && s.focused) return next(2);
      if (cur === 3 && wasLanded.current && s.phase === 'flying') return next(4);
    }, 200);
    return () => clearInterval(id);
  }, [step]);

  if (step === null || mapOpen || classicOpen || phase === 'intro' || phase === 'launching') return null;
  const key = STEPS[Math.min(step, STEPS.length - 1)];
  const copy = ui.tutorial.steps[key];
  const last = step >= STEPS.length - 1;

  return (
    <div
      className={`no-print pointer-events-none fixed inset-x-0 z-[15] flex justify-center px-3 ${isMobile ? 'top-[212px]' : 'top-[84px]'}`}
      role="status"
      aria-live="polite"
    >
      <div key={step} className="glass rise pointer-events-auto w-full max-w-[380px] rounded-2xl p-4" style={{ boxShadow: '0 0 0 1px rgba(132,247,255,0.35), 0 16px 40px -16px rgba(4,5,28,0.8)' }}>
        <div className="flex items-center justify-between gap-2">
          <span className="eyebrow flex items-center gap-1.5 !text-[#84f7ff]">
            <IconSparkle size={14} /> {fmt(t(ui.tutorial.of), { n: step + 1, total: STEPS.length })}
          </span>
          <span className="flex gap-1" aria-hidden="true">
            {STEPS.map((_, i) => (
              <span key={i} className={`h-1.5 w-4 rounded-full ${i <= step ? 'bg-[#84f7ff]' : 'bg-white/15'}`} />
            ))}
          </span>
        </div>
        <p className="mt-2 font-display text-lg font-semibold text-white">{t(copy.title)}</p>
        <p className="mt-1 text-sm leading-relaxed text-[#d5dbff]">{t(isTouch ? copy.touch : copy.body)}</p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <button type="button" className="btn btn-ghost btn-sm text-[#a9b3e6]" onClick={(e) => { blurOnMouse(e); endTutorial(); }}>
            {t(ui.tutorial.skip)}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={(e) => {
              blurOnMouse(e);
              if (last) endTutorial();
              else setState({ tutorial: step + 1 });
            }}
          >
            {last ? t(ui.tutorial.done) : t(ui.tutorial.next)}
          </button>
        </div>
      </div>
    </div>
  );
}
