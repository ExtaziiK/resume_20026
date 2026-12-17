import { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { PLANET_BY_ID, TOUR } from '../data/planets';
import type { PlanetId } from '../data/types';
import { fmt, ui } from '../data/ui';
import { openClassic, useStore } from '../state/store';
import { backToGalaxy, endTour, goToPlanet, startTour, tourNext } from '../systems/director';
import { useIsMobile, useT } from './hooks';
import { IconArrowLeft, IconArrowRight, IconBook, IconClose, IconPlay, IconSparkle } from './icons';
import { PlanetContent } from './panels';

const pad = (n: number) => String(n).padStart(2, '0');

function useViewportHeight() {
  const [h, setH] = useState(() => window.innerHeight);
  useEffect(() => {
    const on = () => setH(window.innerHeight);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return h;
}

function Footer() {
  const t = useT();
  const isMobile = useIsMobile();
  // Phones get the short planet name so both buttons fit on one row.
  const nextLabel = (id: PlanetId, manual: boolean) =>
    isMobile
      ? fmt(t(ui.tour.continueTo), { planet: t(PLANET_BY_ID[id].short) })
      : fmt(t(manual ? ui.panel.continueTo : ui.tour.continueTo), { planet: t(PLANET_BY_ID[id].name) });
  const s = useStore(useShallow((s) => ({ mode: s.mode, tourIndex: s.tourIndex, tourFinished: s.tourFinished, visited: s.visited, active: s.active })));
  const guided = s.mode === 'guided';
  const last = s.tourIndex >= TOUR.length - 1;
  // The next planet not seen yet, counting forward from the current one so a
  // visitor keeps moving round the system instead of jumping back to planet 1.
  const from = s.active ? TOUR.indexOf(s.active) : -1;
  const nextUnvisited = TOUR.map((_, i) => TOUR[(from + 1 + i) % TOUR.length]).find(
    (id) => !s.visited.includes(id) && id !== s.active,
  );

  if (guided && (last || s.tourFinished)) {
    return (
      <div className="flex w-full flex-col gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-[#ffe3a3]">
          <IconSparkle size={16} /> {t(ui.tour.complete)}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={() => { endTour(); void backToGalaxy(); }}>
            {t(ui.tour.exploreFreely)}
          </button>
          <button type="button" className="btn btn-soft" onClick={() => startTour(0)}>
            <IconPlay size={14} /> {t(ui.tour.restart)}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      <button type="button" className="btn btn-primary" onClick={() => void backToGalaxy()}>
        <IconArrowLeft size={16} /> {t(ui.panel.back)}
      </button>
      {guided ? (
        <>
          <button type="button" className="btn btn-soft" onClick={() => tourNext()}>
            {nextLabel(TOUR[s.tourIndex + 1], false)} <IconArrowRight size={16} />
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => endTour()}>
            {t(ui.tour.end)}
          </button>
        </>
      ) : (
        nextUnvisited && (
          <button type="button" className="btn btn-soft" onClick={() => void goToPlanet(nextUnvisited)}>
            {nextLabel(nextUnvisited, true)} <IconArrowRight size={16} />
          </button>
        )
      )}
    </div>
  );
}

/** The chapter of the resume attached to the planet the ship has landed on. */
export function PlanetPanel() {
  const t = useT();
  const { phase, active, classicOpen, tourIndex, mode } = useStore(
    useShallow((s) => ({ phase: s.phase, active: s.active, classicOpen: s.classic.open, tourIndex: s.tourIndex, mode: s.mode })),
  );
  const isMobile = useIsMobile();
  const vh = useViewportHeight();
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const open = phase === 'landed' && !!active;

  useEffect(() => {
    if (!open) return;
    body.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [open, active]);

  if (!open || !active || classicOpen) return null;
  const p = PLANET_BY_ID[active];

  return (
    <aside
      className="planet-panel glass-strong rise no-print"
      style={isMobile ? { height: Math.round(vh * 0.56) } : undefined}
      aria-labelledby="planet-panel-title"
    >
      <header className="relative shrink-0 overflow-hidden px-5 pb-4 pt-5 md:px-6 md:pt-6">
        <div aria-hidden="true" className="absolute inset-0 opacity-70" style={{ background: `radial-gradient(120% 140% at 0% 0%, ${p.color}55, transparent 60%), radial-gradient(90% 120% at 100% 0%, ${p.color2}33, transparent 60%)` }} />
        <div className="relative">
          <div className="flex items-center gap-2 pr-10">
            <span className="chip shrink-0 whitespace-nowrap font-mono !text-[11px]" style={{ borderColor: `${p.color2}88` }}>
              {t(ui.panel.planet)} {pad(p.order)}
            </span>
            <span className="eyebrow min-w-0 truncate" style={{ color: p.color2 }} title={t(p.theme)}>
              {t(p.theme)}
            </span>
          </div>
          <h2 id="planet-panel-title" ref={heading} tabIndex={-1} className="mt-2 font-display text-[28px] font-bold leading-tight text-white outline-none md:text-[32px]">
            {t(p.name)}
          </h2>
          <p className="mt-1 text-sm text-[#c9d2ff]">{t(p.teaser)}</p>
          {mode === 'guided' && (
            <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-[#a9bbff]">
              {t(ui.tour.label)} · {fmt(t(ui.tour.stop), { n: tourIndex + 1, total: TOUR.length })}
            </p>
          )}
          <button type="button" className="btn btn-soft btn-icon absolute right-0 top-0" aria-label={t(ui.panel.close)} title={t(ui.panel.close)} onClick={() => void backToGalaxy()}>
            <IconClose />
          </button>
        </div>
      </header>

      <div ref={body} className="scroll-soft min-h-0 flex-1 overflow-y-auto px-5 pb-6 md:px-6">
        <PlanetContent id={active} />
        <button type="button" className="btn btn-ghost btn-sm mt-6 text-[#a9bbff]" onClick={() => openClassic(p.section)}>
          <IconBook size={14} /> {t(ui.panel.readClassic)}
        </button>
      </div>

      <footer className="shrink-0 border-t border-white/10 bg-[#0d1240]/40 px-4 py-3 md:px-5">
        <Footer />
      </footer>
    </aside>
  );
}
