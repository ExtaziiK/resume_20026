import { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { PLANET_BY_ID, TOUR } from '../data/planets';
import { fmt, ui } from '../data/ui';
import { useStore } from '../state/store';
import { backToGalaxy, endTour, goToPlanet, startTour, tourNext } from '../systems/director';
import { useIsMobile, useT } from './hooks';
import { IconArrowLeft, IconArrowRight, IconClose, IconPlay } from './icons';
import { PlanetIllustration } from './illustrations';
import { PlanetContent } from './panels';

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
  const s = useStore(useShallow((s) => ({ mode: s.mode, tourIndex: s.tourIndex, tourFinished: s.tourFinished, visited: s.visited, active: s.active })));
  const guided = s.mode === 'guided';
  const last = s.tourIndex >= TOUR.length - 1;
  // The next planet not seen yet, counting forward from the current one so a
  // visitor keeps moving round the system instead of jumping back to planet 1.
  const from = s.active ? TOUR.indexOf(s.active) : -1;
  const nextUnvisited = TOUR.map((_, i) => TOUR[(from + 1 + i) % TOUR.length]).find((id) => !s.visited.includes(id) && id !== s.active);
  const next = guided ? TOUR[s.tourIndex + 1] : nextUnvisited;
  const nextName = next ? t(PLANET_BY_ID[next].short) : '';

  if (guided && (last || s.tourFinished)) {
    return (
      <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2">
        <p className="text-sm font-medium text-white">{t(ui.tour.complete)}</p>
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn btn-soft" onClick={() => startTour(0)}>
            <IconPlay size={14} /> {t(ui.tour.restart)}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              endTour();
              void backToGalaxy();
            }}
          >
            {t(ui.tour.exploreFreely)}
          </button>
        </div>
      </div>
    );
  }

  return (
    // Both buttons share the row; if a long (French) name doesn't fit they stack, full width.
    <div className="flex w-full flex-wrap items-center gap-2">
      <button type="button" className="btn btn-soft grow" onClick={() => void backToGalaxy()}>
        <IconArrowLeft size={16} /> {t(isMobile ? ui.panel.backShort : ui.panel.back)}
      </button>
      {next && (
        <button type="button" className="btn btn-primary min-w-0 max-w-full grow" onClick={() => (guided ? tourNext() : void goToPlanet(next))}>
          <span className="truncate">{fmt(t(ui.panel.next), { planet: nextName })}</span> <IconArrowRight size={16} className="shrink-0" />
        </button>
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
    <aside className="planet-panel glass-strong rise no-print" style={isMobile ? { height: Math.round(vh * 0.56) } : undefined} aria-labelledby="planet-panel-title">
      <header className="flex shrink-0 items-start gap-3 border-b border-white/[0.07] px-5 pb-4 pt-4 md:px-6 md:pt-5">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[12px] font-medium text-[#9aa2b0]">
            <span className="dot" style={{ background: p.color }} />
            <span className="truncate">{t(p.name)}</span>
            {mode === 'guided' && (
              <span className="shrink-0 text-[#808897]">· {fmt(t(ui.panel.tour), { n: tourIndex + 1, total: TOUR.length })}</span>
            )}
          </p>
          <h2 id="planet-panel-title" ref={heading} tabIndex={-1} className="mt-1.5 text-[21px] font-semibold leading-snug tracking-[-0.01em] text-white outline-none md:text-[23px]">
            {t(p.theme)}
          </h2>
        </div>
        <button type="button" className="btn btn-ghost btn-icon -mr-2 shrink-0" aria-label={t(ui.panel.close)} title={t(ui.panel.close)} onClick={() => void backToGalaxy()}>
          <IconClose />
        </button>
      </header>

      <div ref={body} className="scroll-soft min-h-0 flex-1 overflow-y-auto px-5 pb-7 pt-5 md:px-6">
        <PlanetIllustration key={active} id={active} />
        <div className="mt-6">
          <PlanetContent id={active} />
        </div>
      </div>

      <footer className="shrink-0 border-t border-white/[0.07] px-4 py-3 md:px-5">
        <Footer />
      </footer>
    </aside>
  );
}
