import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { profile } from '../data/resume';
import { ui } from '../data/ui';
import { getState, openClassic, useStore } from '../state/store';
import { startExploration, startTour } from '../systems/director';
import { useT } from './hooks';
import { IconArrowRight, IconPlay } from './icons';

/** Title card over the slowly turning galaxy. */
export function IntroOverlay() {
  const t = useT();
  const phase = useStore((s) => s.phase);
  const ready = useStore((s) => s.sceneReady);
  const classicOpen = useStore((s) => s.classic.open);
  const [gone, setGone] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const startBtn = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el || getState().reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-reveal]', { y: 16, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', delay: 0.1 });
    }, el);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (ready && !classicOpen) startBtn.current?.focus({ preventScroll: true });
  }, [ready, classicOpen]);

  useEffect(() => {
    if (phase === 'intro' || gone) return;
    const el = root.current;
    if (!el || getState().reducedMotion) {
      setGone(true);
      return;
    }
    const tw = gsap.to(el, { opacity: 0, y: -20, duration: 0.6, ease: 'power2.in', onComplete: () => setGone(true) });
    return () => {
      tw.kill();
    };
  }, [phase, gone]);

  if (gone) return null;

  return (
    <section aria-labelledby="intro-title" className="no-print pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-6 pt-14">
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 55% 50% at 50% 52%, rgba(5,6,10,0.7) 0%, rgba(5,6,10,0.3) 60%, rgba(5,6,10,0) 85%)' }}
      />
      <div ref={root} className="pointer-events-auto relative max-w-2xl text-center">
        <h1 id="intro-title" data-reveal className="text-[clamp(2.4rem,8vw,4.75rem)] font-semibold leading-none tracking-[-0.02em] text-white">
          {profile.name}
        </h1>
        <p data-reveal className="mt-4 text-base font-medium text-[#c3c9d3] md:text-lg">
          <span className="block sm:inline">{t(profile.title)}</span>
          <span className="mx-2 hidden text-[#808897] sm:inline">·</span>
          <span className="mt-1 block text-[#9aa2b0] sm:mt-0 sm:inline sm:text-[#c3c9d3]">{t(profile.specialties)}</span>
        </p>

        <div data-reveal className="mx-auto mt-10 max-w-md">
          <p className="text-lg font-medium text-white md:text-xl">{t(ui.intro.welcome)}</p>
          <p className="mt-1 text-[15px] text-[#9aa2b0]">{t(ui.intro.mission)}</p>
        </div>

        <div data-reveal className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            ref={startBtn}
            type="button"
            className="btn btn-primary btn-lg min-w-[230px] font-semibold uppercase tracking-[0.08em]"
            disabled={!ready}
            onClick={() => void startExploration()}
          >
            {ready ? (
              t(ui.intro.start)
            ) : (
              <>
                <span className="spin inline-block h-4 w-4 rounded-full border-2 border-[#0b0d12]/25 border-t-[#0b0d12]" />
                {t(ui.intro.preparing)}
              </>
            )}
          </button>
          <button type="button" className="btn btn-soft btn-lg" disabled={!ready} onClick={() => startTour(0)}>
            <IconPlay size={16} /> {t(ui.intro.tour)}
          </button>
        </div>
        <div data-reveal className="mt-4">
          <button type="button" className="inline-flex items-center gap-1.5 text-sm text-[#9aa2b0] underline-offset-4 hover:text-white hover:underline" onClick={() => openClassic()}>
            {t(ui.intro.classic)} <IconArrowRight size={14} />
          </button>
        </div>
      </div>
    </section>
  );
}
