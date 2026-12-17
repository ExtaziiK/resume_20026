import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { PLANET_BY_ID, PLANETS, TOUR } from '../data/planets';
import type { PlanetId } from '../data/types';
import { fmt, ui } from '../data/ui';
import { nav, ship } from '../state/runtime';
import { getState, useStore } from '../state/store';
import { destination } from '../systems/destination';
import {
  backToGalaxy,
  endTour,
  explore,
  goToPlanet,
  restartTutorial,
  setNavMode,
  skipLaunch,
  takeManualControl,
  tourGoTo,
  tourNext,
} from '../systems/director';
import { blurOnMouse, useIsMobile, useRaf, useT } from './hooks';
import { IconKeyboard, IconPlay, IconSkip, IconStop } from './icons';
import { Minimap } from './Minimap';
import { formatDistance } from './overlayRegistry';

const pad = (n: number) => String(n).padStart(2, '0');

function PlanetTag({ id }: { id: PlanetId }) {
  const t = useT();
  const p = PLANET_BY_ID[id];
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="dot" style={{ background: p.color2, boxShadow: `0 0 10px ${p.color2}` }} />
      <span className="font-semibold text-white">{t(p.short)}</span>
    </span>
  );
}

// ---------------------------------------------------------------------------

function LocationCard() {
  const t = useT();
  const s = useStore(
    useShallow((s) => ({
      phase: s.phase,
      focused: s.focused,
      active: s.active,
      autopilot: s.autopilot,
      mode: s.mode,
      tourIndex: s.tourIndex,
      tourFinished: s.tourFinished,
      visited: s.visited,
      nearby: s.nearby,
    })),
  );
  const isMobile = useIsMobile();
  const dest = destination(s);

  let status: ReactNode;
  if (s.phase === 'launching') status = t(ui.hud.launching);
  else if (s.phase === 'landing' && s.active) status = <>{t(ui.hud.landing)} <PlanetTag id={s.active} /></>;
  else if (s.phase === 'landed' && s.active) status = <>{t(ui.hud.landed)} <PlanetTag id={s.active} /></>;
  else if (s.phase === 'takingOff') status = t(ui.hud.takingOff);
  else if (s.autopilot) status = <>{t(ui.hud.heading)} <PlanetTag id={s.autopilot} /></>;
  else if (s.focused) status = <>{t(ui.hud.near)} <PlanetTag id={s.focused} /></>;
  else status = t(ui.hud.deepSpace);

  const flying = s.phase === 'flying';
  let next: ReactNode = null;
  if (flying && !s.autopilot) {
    if (s.mode === 'guided' && !s.tourFinished) next = <>{fmt(t(ui.tour.stop), { n: s.tourIndex + 1, total: TOUR.length })} · <PlanetTag id={TOUR[s.tourIndex]} /></>;
    else if (dest) next = <>{t(ui.hud.nextStop)} · <PlanetTag id={dest} /></>;
    else next = t(ui.hud.allExplored);
  }

  return (
    <div
      className={`glass pointer-events-auto rounded-2xl px-4 py-3 text-sm ${isMobile && s.phase !== 'landed' ? 'w-[calc(100vw-9.25rem)]' : 'w-[min(320px,calc(100vw-1rem))]'}`}
      aria-live="polite"
    >
      <div className="eyebrow mb-1">{t(ui.hud.location)}</div>
      <div className="text-[15px] text-[#dfe4ff]">{status}</div>
      {next && <div className="mt-1.5 text-xs text-[#b9c3f5]">{next}</div>}
      {flying && !isMobile && s.nearby.length > 0 && (
        <div className="mt-3 border-t border-white/10 pt-2.5">
          <div className="eyebrow mb-1.5">{t(ui.hud.nearby)}</div>
          <ul className="space-y-1">
            {s.nearby.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1 text-left text-[13px] hover:bg-white/10"
                  onClick={(e) => {
                    blurOnMouse(e);
                    void goToPlanet(n.id);
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="font-mono text-[11px] text-[#8f9ad6]">{pad(PLANET_BY_ID[n.id].order)}</span>
                    <PlanetTag id={n.id} />
                  </span>
                  <span className="font-mono text-[11px] text-[#a9b3e6]">{formatDistance(n.dist)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function SpeedGauge() {
  const t = useT();
  const val = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const boost = useRef<HTMLSpanElement>(null);
  const last = useRef(0);
  useRaf((now) => {
    if (now - last.current < 90) return;
    last.current = now;
    const sp = ship.speed;
    if (val.current) val.current.textContent = String(Math.round(sp * 10));
    if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, sp / 46).toFixed(3)})`;
    if (boost.current) boost.current.style.opacity = ship.boost > 0.4 ? '1' : '0.25';
  });
  return (
    <div className="min-w-[132px]">
      <div className="flex items-baseline justify-between gap-2">
        <span className="eyebrow">{t(ui.hud.speed)}</span>
        <span ref={boost} className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#ffd166]" style={{ opacity: 0.25 }}>
          {t(ui.hud.boost)}
        </span>
      </div>
      <div className="mt-0.5 font-mono text-white">
        <span ref={val} className="text-xl font-semibold">0</span> <span className="text-[11px] text-[#a9b3e6]">m/s</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div ref={bar} className="h-full origin-left rounded-full" style={{ transform: 'scaleX(0)', background: 'linear-gradient(90deg,#84f7ff,#93b7ff,#ff9fcf)' }} />
      </div>
    </div>
  );
}

function Explored() {
  const t = useT();
  const visited = useStore((s) => s.visited);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="eyebrow">{t(ui.hud.explored)}</span>
        <span className="font-mono text-xs text-white">
          {visited.length}/{PLANETS.length}
        </span>
      </div>
      <div className="mt-1.5 flex gap-1" aria-hidden="true">
        {PLANETS.map((p) => (
          <span
            key={p.id}
            title={p.name.en}
            className="h-1.5 flex-1 rounded-full"
            style={{ background: visited.includes(p.id) ? p.color2 : 'rgba(255,255,255,0.12)', boxShadow: visited.includes(p.id) ? `0 0 8px ${p.color2}` : undefined }}
          />
        ))}
      </div>
    </div>
  );
}

export function ModeToggle() {
  const t = useT();
  const mode = useStore((s) => s.mode);
  return (
    <div className="flex items-center gap-2">
      <span className="eyebrow hidden xl:inline">{t(ui.hud.modeLabel)}</span>
      <div className="segmented" role="group" aria-label={t(ui.hud.modeLabel)}>
        <button type="button" aria-pressed={mode === 'manual'} onClick={(e) => { blurOnMouse(e); setNavMode('manual'); }}>
          {t(ui.hud.manual)}
        </button>
        <button type="button" aria-pressed={mode === 'guided'} onClick={(e) => { blurOnMouse(e); setNavMode('guided'); }}>
          {t(ui.hud.guided)}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

type Layout = Record<'KeyW' | 'KeyA' | 'KeyS' | 'KeyD' | 'KeyE' | 'KeyM', string>;
const QWERTY: Layout = { KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyE: 'E', KeyM: 'M' };

/** Shows the real key labels (e.g. Z Q S D on AZERTY) when the browser can tell. */
function useKeyLabels(): Layout {
  const [labels, setLabels] = useState<Layout>(QWERTY);
  useEffect(() => {
    const kb = (navigator as Navigator & { keyboard?: { getLayoutMap?: () => Promise<Map<string, string>> } }).keyboard;
    kb?.getLayoutMap?.()
      .then((map) => {
        const get = (code: keyof Layout) => (map.get(code) ?? QWERTY[code]).toUpperCase();
        setLabels({ KeyW: get('KeyW'), KeyA: get('KeyA'), KeyS: get('KeyS'), KeyD: get('KeyD'), KeyE: get('KeyE'), KeyM: get('KeyM') });
      })
      .catch(() => undefined);
  }, []);
  return labels;
}

function ControlsHelp() {
  const t = useT();
  const k = useKeyLabels();
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem('km-controls') !== '0';
    } catch {
      return true;
    }
  });
  const toggle = () => {
    setOpen((o) => {
      try {
        localStorage.setItem('km-controls', o ? '0' : '1');
      } catch {
        /* ignore */
      }
      return !o;
    });
  };
  return (
    <div className="glass pointer-events-auto rounded-2xl px-3 py-2.5 text-xs text-[#c9d2ff]">
      <button type="button" className="flex w-full items-center gap-2 text-left" aria-expanded={open} onClick={(e) => { blurOnMouse(e); toggle(); }}>
        <IconKeyboard size={16} />
        <span className="eyebrow">{t(ui.map.controls)}</span>
      </button>
      {open && (
        <div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5">
          <span className="flex gap-1">
            <kbd className="keycap">{k.KeyW}</kbd>
            <kbd className="keycap">{k.KeyA}</kbd>
            <kbd className="keycap">{k.KeyS}</kbd>
            <kbd className="keycap">{k.KeyD}</kbd>
          </span>
          <span>
            {t(ui.hud.controls.thrust)} / {t(ui.hud.controls.turn)} <span className="text-[#8f9ad6]">(↑ ← ↓ →)</span>
          </span>
          <kbd className="keycap w-max">Space</kbd>
          <span>{t(ui.hud.controls.boost)}</span>
          <kbd className="keycap w-max">{k.KeyE}</kbd>
          <span>{t(ui.hud.controls.explore)}</span>
          <span className="flex gap-1">
            <kbd className="keycap">{k.KeyM}</kbd>
            <kbd className="keycap">Esc</kbd>
          </span>
          <span>
            {t(ui.hud.controls.map)} / {t(ui.hud.controls.menu)}
          </span>
          <span className="keycap w-max">🖱</span>
          <span>{t(ui.hud.controls.look)}</span>
          <span />
          <button type="button" className="w-max text-[11px] text-[#84f7ff] underline-offset-2 hover:underline" onClick={(e) => { blurOnMouse(e); restartTutorial(); }}>
            {t(ui.hud.tutorialAgain)}
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bottom-centre contextual bar

function Bar({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'focus' }) {
  return (
    <div
      className={`glass rise pointer-events-auto flex max-w-[calc(100vw-1rem)] items-center gap-3 rounded-2xl px-4 py-2.5 text-sm ${tone === 'focus' ? 'ring-1 ring-white/40' : ''}`}
      style={tone === 'focus' ? { boxShadow: '0 0 40px -6px rgba(132,247,255,0.45)' } : undefined}
    >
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
    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10 sm:w-40">
      <div ref={ref} className="h-full origin-left rounded-full bg-gradient-to-r from-[#84f7ff] to-[#d6aaff]" style={{ transform: 'scaleX(0)' }} />
    </div>
  );
}

function BottomBar() {
  const t = useT();
  const s = useStore(
    useShallow((s) => ({ phase: s.phase, focused: s.focused, autopilot: s.autopilot, mode: s.mode, tourIndex: s.tourIndex, tourFinished: s.tourFinished, isTouch: s.isTouch, tutorial: s.tutorial })),
  );
  const guided = s.mode === 'guided';

  if (s.phase === 'launching')
    return (
      <Bar>
        <span className="text-[#dfe4ff]">{t(ui.hud.launching)}…</span>
        <button type="button" className="btn btn-soft btn-sm" onClick={(e) => { blurOnMouse(e); skipLaunch(); }}>
          <IconSkip size={14} /> {t(ui.intro.skip)} <kbd className="keycap ml-1">Esc</kbd>
        </button>
      </Bar>
    );

  if (s.phase === 'landing')
    return (
      <Bar>
        <span className="blink inline-block h-2 w-2 rounded-full bg-[#84f7ff]" />
        <span className="text-[#dfe4ff]">{t(ui.hud.landing)}…</span>
        <button type="button" className="btn btn-soft btn-sm" onClick={(e) => { blurOnMouse(e); void backToGalaxy(); }}>
          {t(ui.hud.cancel)}
        </button>
      </Bar>
    );

  if (s.phase === 'takingOff')
    return (
      <Bar>
        <span className="blink inline-block h-2 w-2 rounded-full bg-[#ffd166]" />
        <span className="text-[#dfe4ff]">{t(ui.hud.takingOff)}…</span>
        <button type="button" className="btn btn-soft btn-sm" onClick={(e) => { blurOnMouse(e); explore(); }}>
          {t(ui.hud.stay)}
        </button>
      </Bar>
    );

  if (s.phase !== 'flying') return null;

  if (s.autopilot)
    return (
      <Bar>
        <span className="eyebrow">{t(ui.hud.autopilot)}</span>
        <span className="hidden text-[#dfe4ff] sm:inline">
          {guided && !s.tourFinished ? `${fmt(t(ui.tour.stop), { n: s.tourIndex + 1, total: TOUR.length })} · ` : ''}
        </span>
        <PlanetTag id={s.autopilot} />
        <AutopilotProgress />
        <button type="button" className="btn btn-soft btn-sm" onClick={(e) => { blurOnMouse(e); takeManualControl(); }}>
          {t(ui.hud.takeControl)}
        </button>
      </Bar>
    );

  if (s.focused) {
    const p = PLANET_BY_ID[s.focused];
    return (
      <Bar tone="focus">
        <span className="hidden min-w-0 flex-col sm:flex">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#a9bbff]">
            {pad(p.order)} · {t(p.theme)}
          </span>
          <PlanetTag id={s.focused} />
        </span>
        <button type="button" className="btn btn-primary" onClick={(e) => { blurOnMouse(e); explore(); }}>
          {!s.isTouch && <kbd className="keycap !bg-[#0b0f33]/15 !text-[#0b0f33]">E</kbd>}
          {t(ui.hud.explore)} <span className="sm:hidden">{t(p.short)}</span>
        </button>
      </Bar>
    );
  }

  if (guided && !s.tourFinished)
    return (
      <Bar>
        <span className="eyebrow">{t(ui.tour.label)}</span>
        <span className="text-[#dfe4ff]">{fmt(t(ui.tour.stop), { n: s.tourIndex + 1, total: TOUR.length })}</span>
        <PlanetTag id={TOUR[s.tourIndex]} />
        <button type="button" className="btn btn-primary btn-sm" onClick={(e) => { blurOnMouse(e); tourGoTo(getState().tourIndex); }}>
          <IconPlay size={14} /> {t(ui.tour.go)}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => { blurOnMouse(e); tourNext(); }}>
          <IconSkip size={14} /> {t(ui.tour.skip)}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => { blurOnMouse(e); endTour(); }}>
          <IconStop size={14} /> {t(ui.tour.end)}
        </button>
      </Bar>
    );

  return null;
}

function BoundaryWarning() {
  const t = useT();
  const boundary = useStore((s) => s.boundary);
  if (!boundary) return null;
  return (
    <div className="rise pointer-events-none fixed left-1/2 top-24 z-20 -translate-x-1/2 rounded-full border border-[#ffd166]/50 bg-[#2a1d4a]/80 px-4 py-2 text-sm font-semibold text-[#ffd166] backdrop-blur" role="status">
      {t(ui.hud.edge)}
    </div>
  );
}

// ---------------------------------------------------------------------------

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
      {/* top-left: where am I */}
      <div className="absolute left-2 top-[68px] md:left-4 md:top-[84px]">{(!isMobile || !onPlanet) && <LocationCard />}</div>

      {/* top-right: navigation mode */}
      {!onPlanet && !isMobile && (
        <div className="glass pointer-events-auto absolute right-4 top-[84px] flex items-center gap-2 rounded-2xl px-3 py-2">
          <ModeToggle />
        </div>
      )}

      {/* bottom-right: minimap + gauges */}
      {!onPlanet && !mapOpen && (
        <div className={`glass pointer-events-auto absolute rounded-2xl ${isMobile ? 'right-2 top-[68px] w-[124px] p-2.5' : 'bottom-4 right-4 w-[212px] p-3'}`}>
          <Minimap size={isMobile ? 104 : 188} />
          {!isMobile && (
            <div className="mt-3 space-y-3">
              <SpeedGauge />
              <Explored />
            </div>
          )}
        </div>
      )}

      {/* bottom-left: controls */}
      {!onPlanet && !isTouch && !isMobile && (
        <div className="absolute bottom-4 left-4 w-[290px]">
          <ControlsHelp />
        </div>
      )}

      {/* bottom-centre: contextual actions */}
      <div className={`absolute inset-x-0 flex justify-center px-2 ${isTouch && phase === 'flying' ? 'bottom-[150px]' : 'bottom-5'}`}>
        <BottomBar />
      </div>

      <BoundaryWarning />
    </div>
  );
}
