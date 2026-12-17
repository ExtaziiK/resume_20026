import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { profile } from '../data/resume';
import { ui } from '../data/ui';
import { getState, openClassic, useStore } from '../state/store';
import { startExploration, startTour } from '../systems/director';
import { useT } from './hooks';
import { IconBook, IconPlay, IconRocket } from './icons';

/** Cinematic title card. The galaxy keeps slowly turning behind it. */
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
      gsap.from('[data-reveal]', { y: 26, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out', delay: 0.15 });
      gsap.from('[data-name] span', { yPercent: 60, opacity: 0, duration: 1.1, stagger: 0.035, ease: 'power4.out', delay: 0.25 });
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
    const tw = gsap.to(el, { opacity: 0, y: -30, scale: 0.98, duration: 0.7, ease: 'power2.in', onComplete: () => setGone(true) });
    return () => {
      tw.kill();
    };
  }, [phase, gone]);

  if (gone) return null;
  const name = 'KADER MEHRI';

  return (
    <section aria-labelledby="intro-title" className="no-print pointer-events-none fixed inset-0 z-20 flex items-center justify-center px-5 pt-16">
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 60% 55% at 50% 52%, rgba(8,11,43,0.62) 0%, rgba(8,11,43,0.25) 55%, rgba(8,11,43,0) 80%)' }}
      />
      <div ref={root} className="pointer-events-auto relative max-w-3xl text-center">
        <p data-reveal className="eyebrow mb-4">
          {t(ui.intro.eyebrow)}
        </p>
        <h1 id="intro-title" data-name className="font-display text-[clamp(2.8rem,10vw,6.6rem)] font-extrabold leading-[0.95] tracking-tight">
          {name.split('').map((c, i) => (
            <span key={i} className="gradient-text inline-block" style={{ whiteSpace: 'pre' }}>
              {c}
            </span>
          ))}
        </h1>
        <p data-reveal className="mt-4 font-display text-xl font-semibold text-white md:text-2xl">
          {t(profile.title)}
        </p>
        <p data-reveal className="mt-1 font-mono text-sm tracking-wide text-[#a9e9ff] md:text-base">
          {t(profile.specialties)} · {t(profile.location)}
        </p>
        <p data-reveal className="mx-auto mt-4 max-w-xl text-base text-[#d5dbff] md:text-lg">
          {t(profile.tagline)}
        </p>

        <div data-reveal className="mx-auto mt-7 max-w-md rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 backdrop-blur-sm">
          <p className="font-display text-lg font-semibold text-white">{t(ui.intro.welcome)}</p>
          <p className="text-sm text-[#c9d2ff]">{t(ui.intro.mission)}</p>
        </div>

        <div data-reveal className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button ref={startBtn} type="button" className="btn btn-primary btn-lg min-w-[240px] uppercase tracking-wider" disabled={!ready} onClick={() => void startExploration()}>
            {ready ? (
              <>
                <IconRocket /> {t(ui.intro.start)}
              </>
            ) : (
              <>
                <span className="spin inline-block h-4 w-4 rounded-full border-2 border-[#0b0f33]/30 border-t-[#0b0f33]" />
                {t(ui.intro.preparing)}
              </>
            )}
          </button>
          <button type="button" className="btn btn-soft btn-lg" disabled={!ready} onClick={() => startTour(0)}>
            <IconPlay /> {t(ui.intro.tour)}
          </button>
        </div>
        <div data-reveal className="mt-3">
          <button type="button" className="btn btn-ghost btn-sm text-[#c9d2ff]" onClick={() => openClassic()}>
            <IconBook size={16} /> {t(ui.intro.classic)}
          </button>
        </div>
        <p data-reveal className="mx-auto mt-5 max-w-md text-xs text-[#9aa6dd]">
          {t(ui.intro.hint)}
        </p>
      </div>
    </section>
  );
}
