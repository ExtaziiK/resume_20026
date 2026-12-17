import { useRef, useState, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { PLANET_BY_ID, TOUR } from '../data/planets';
import type { PlanetId } from '../data/types';
import { fmt, ui } from '../data/ui';
import { nav } from '../state/runtime';
import { getState, useStore } from '../state/store';
import { backToGalaxy, endTour, explore, restartTutorial, skipLaunch, takeManualControl, tourGoTo } from '../systems/director';
import { blurOnMouse, useIsMobile, useKeyLabels, useRaf, useT } from './hooks';
import { IconClose } from './icons';
import { Minimap } from './Minimap';

function Name({ id }: { id: PlanetId }) {
  const t = useT();
  const p = PLANET_BY_ID[id];
  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-white">
      <span className="dot" style={{ background: p.color }} />
      {t(p.short)}
    </span>
  );
}

/** The one contextual action at the bottom of the screen. */
function Pill({ children }: { children: ReactNode }) {
  return (
    <div className="glass rise pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-3 rounded-xl py-1.5 pl-4 pr-1.5 text-sm text-[#b4bbc7]">
      {children}
    </div>
  );
}

function AutopilotProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useRaf(() => {
    if (ref.current) ref.current.style.transform = `scaleX(${nav.progress.toFixed(3)})`;
  });
  return (
    <div className="hidden h-1 w-24 overflow-hidden rounded-full bg-white/10 sm:block">
      <div ref={ref} className="h-full origin-left rounded-full bg-[#8fb4ff]" style={{ transform: 'scaleX(0)' }} />
    </div>
  );
}

function BottomBar() {
  const t = useT();
  const k = useKeyLabels();
  const s = useStore(
    useShallow((s) => ({
      phase: s.phase,
      focused: s.focused,
      autopilot: s.autopilot,
      active: s.active,
      mode: s.mode,
      tourIndex: s.tourIndex,
      tourFinished: s.tourFinished,
      isTouch: s.isTouch,
    })),
  );

  if (s.phase === 'launching')
    return (
      <Pill>
        <span>{t(ui.hud.launching)}…</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => { blurOnMouse(e); skipLaunch(); }}>
          {t(ui.intro.skip)} {!s.isTouch && <kbd className="keycap">Esc</kbd>}
        </button>
      </Pill>
    );

  if (s.phase === 'landing' && s.active)
    return (
      <Pill>
        <span className="inline-flex items-center gap-2">
          {t(ui.hud.landing)} <Name id={s.active} />
        </span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => { blurOnMouse(e); void backToGalaxy(); }}>
          {t(ui.hud.cancel)}
        </button>
      </Pill>
    );

  if (s.phase === 'takingOff')
    return (
      <Pill>
        <span>{t(ui.hud.takingOff)}…</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => { blurOnMouse(e); explore(); }}>
          {t(ui.hud.stay)}
        </button>
      </Pill>
    );

  if (s.phase !== 'flying') return null;

  if (s.autopilot)
    return (
      <Pill>
        <span className="inline-flex items-center gap-2">
          {t(ui.hud.autopilot)} <Name id={s.autopilot} />
        </span>
        <AutopilotProgress />
        <button type="button" className="btn btn-soft btn-sm" onClick={(e) => { blurOnMouse(e); takeManualControl(); }}>
          {t(ui.hud.takeControl)}
        </button>
      </Pill>
    );

  if (s.focused)
    return (
      <button
        type="button"
        className="btn btn-primary rise pointer-events-auto shadow-[0_12px_32px_-12px_rgba(0,0,0,0.9)]"
        onClick={(e) => {
          blurOnMouse(e);
          explore();
        }}
      >
        {!s.isTouch && <kbd className="keycap !border-black/15 !bg-black/5 !text-[#0b0d12]">{k.KeyE}</kbd>}
        {fmt(t(ui.hud.land), { planet: t(PLANET_BY_ID[s.focused].short) })}
      </button>
    );

  if (s.mode === 'guided' && !s.tourFinished)
    return (
      <Pill>
        <span className="hidden sm:inline">
          {t(ui.tour.label)} · {fmt(t(ui.tour.stop), { n: s.tourIndex + 1, total: TOUR.length })}
        </span>
        <Name id={TOUR[s.tourIndex]} />
        <button type="button" className="btn btn-primary btn-sm" onClick={(e) => { blurOnMouse(e); tourGoTo(getState().tourIndex); }}>
          {t(ui.tour.go)}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => { blurOnMouse(e); endTour(); }}>
          {t(ui.tour.end)}
        </button>
      </Pill>
    );

  return null;
}

/** "?" button with a compact list of the controls. */
function Help() {
  const t = useT();
  const k = useKeyLabels();
  const [open, setOpen] = useState(false);
  const row = (keys: ReactNode, label: string) => (
    <>
      <dt className="flex gap-1">{keys}</dt>
      <dd>{label}</dd>
    </>
  );
  return (
    <div className="pointer-events-auto absolute bottom-5 left-5">
      {open && (
        <div id="hud-help" className="glass rise absolute bottom-12 left-0 w-[256px] rounded-xl p-4 text-[13px] text-[#c3c9d3]">
          <p className="eyebrow mb-3">{t(ui.hud.help)}</p>
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2">
            {row(
              <>
                <kbd className="keycap">{k.KeyW}</kbd>
                <kbd className="keycap">{k.KeyA}</kbd>
                <kbd className="keycap">{k.KeyS}</kbd>
                <kbd className="keycap">{k.KeyD}</kbd>
              </>,
              t(ui.hud.keys.fly),
            )}
            {row(<kbd className="keycap">{t(ui.hud.keys.space)}</kbd>, t(ui.hud.keys.boost))}
            {row(<kbd className="keycap">{k.KeyE}</kbd>, t(ui.hud.keys.land))}
            {row(<kbd className="keycap">Esc</kbd>, t(ui.hud.keys.back))}
            {row(<kbd className="keycap">{k.KeyM}</kbd>, t(ui.hud.keys.map))}
            {row(<kbd className="keycap">{k.KeyT}</kbd>, t(ui.hud.keys.tour))}
            {row(<span className="text-[12px] text-[#808897]">{t(ui.hud.keys.drag)}</span>, t(ui.hud.keys.look))}
          </dl>
          <button
            type="button"
            className="mt-3.5 text-[12px] text-[#e8ebf0] underline underline-offset-2 hover:text-white"
            onClick={(e) => {
              blurOnMouse(e);
              setOpen(false);
              restartTutorial();
            }}
          >
            {t(ui.hud.tutorialAgain)}
          </button>
        </div>
      )}
      <button
        type="button"
        className="glass grid h-9 w-9 place-items-center rounded-full text-sm font-semibold text-[#c3c9d3] hover:text-white"
        aria-expanded={open}
        aria-controls="hud-help"
        aria-label={t(ui.hud.help)}
        title={t(ui.hud.help)}
        onClick={(e) => {
          blurOnMouse(e);
          setOpen((o) => !o);
        }}
      >
        {open ? <IconClose size={16} /> : '?'}
      </button>
    </div>
  );
}

function BoundaryWarning() {
  const t = useT();
  const boundary = useStore((s) => s.boundary);
  if (!boundary) return null;
  return (
    <div className="glass rise pointer-events-none fixed left-1/2 top-[84px] z-20 -translate-x-1/2 rounded-full px-4 py-1.5 text-sm text-[#e8ebf0]" role="status">
      {t(ui.hud.edge)}
    </div>
  );
}

export function HUD() {
  const t = useT();
  const { phase, classicOpen, isTouch, mapOpen } = useStore(
    useShallow((s) => ({ phase: s.phase, classicOpen: s.classic.open, isTouch: s.isTouch, mapOpen: s.mapOpen })),
  );
  const isMobile = useIsMobile();
  if (phase === 'intro' || classicOpen) return null;
  const onPlanet = phase === 'landed' || phase === 'landing' || phase === 'takingOff';

  return (
    <div className="no-print pointer-events-none fixed inset-0 z-10" aria-label={t(ui.hud.label)}>
      {!onPlanet && !mapOpen && (
        <div className={`glass pointer-events-auto absolute rounded-full p-1 ${isMobile ? 'right-3 top-[66px]' : 'bottom-5 right-5'}`}>
          <Minimap size={isMobile ? 92 : 144} />
        </div>
      )}

      {!onPlanet && !isTouch && !isMobile && <Help />}

      <div className={`absolute inset-x-0 flex justify-center px-3 ${isTouch && phase === 'flying' ? 'bottom-[152px]' : 'bottom-5'}`}>
        <BottomBar />
      </div>

      <BoundaryWarning />
    </div>
  );
}
