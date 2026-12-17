import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { DOCK, PLANETS, WORLD_RADIUS } from '../data/planets';
import type { PlanetId } from '../data/types';
import { ui } from '../data/ui';
import { ship } from '../state/runtime';
import { openClassic, setState, useStore } from '../state/store';
import { goToPlanet, restartTutorial, startTour } from '../systems/director';
import { FRAMES } from '../systems/frames';
import { useT } from './hooks';
import { IconBook, IconCheck, IconClose, IconPlay, IconRocket } from './icons';

const pad = (n: number) => String(n).padStart(2, '0');
const S = 1.95; // svg units per world unit
const HALF = (WORLD_RADIUS + 20) * S;

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm text-[#e3e7ff] hover:bg-white/5">
      <span>{label}</span>
      <span className="relative inline-flex">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-white/15 transition-colors peer-checked:bg-[#84f7ff]/80 peer-focus-visible:ring-2 peer-focus-visible:ring-[#8fe9ff]" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

function MapSvg({ selected, onSelect }: { selected: PlanetId | null; onSelect: (id: PlanetId) => void }) {
  const t = useT();
  const { visited, active, phase } = useStore(useShallow((s) => ({ visited: s.visited, active: s.active, phase: s.phase })));
  const orbits = [...new Set(PLANETS.map((p) => p.orbit.radius))];
  const shipX = ship.pos.x * S;
  const shipY = ship.pos.z * S;
  const shipAngle = (Math.atan2(-Math.cos(ship.yaw), -Math.sin(ship.yaw)) * 180) / Math.PI + 90;
  return (
    <svg viewBox={`${-HALF} ${-HALF} ${HALF * 2} ${HALF * 2}`} className="h-full w-full" role="group" aria-label={t(ui.map.title)}>
      <defs>
        <radialGradient id="gm-bg">
          <stop offset="0" stopColor="#5a46be" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#1e246e" stopOpacity="0.45" />
          <stop offset="1" stopColor="#0e1240" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gm-core">
          <stop offset="0" stopColor="#fff2c4" />
          <stop offset="0.4" stopColor="#ffd166" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff9fcf" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r={HALF} fill="url(#gm-bg)" />
      {orbits.map((r) => (
        <circle key={r} r={r * S} fill="none" stroke="rgba(190,205,255,0.18)" strokeWidth="1.5" strokeDasharray="4 6" />
      ))}
      <circle r={29 * S} fill="none" stroke="rgba(200,180,255,0.16)" strokeWidth={18 * S} />
      <circle r={30 * S} fill="url(#gm-core)" />
      <rect x={DOCK.position[0] * S - 6} y={DOCK.position[2] * S - 6} width="12" height="12" rx="3" fill="#eef0ff" opacity="0.85" />
      {PLANETS.map((p) => {
        const f = FRAMES[p.id];
        const x = f.center.x * S;
        const y = f.center.z * S;
        const r = f.R * S * 1.25;
        const isSel = selected === p.id;
        return (
          <g
            key={p.id}
            transform={`translate(${x} ${y})`}
            className="cursor-pointer"
            onClick={() => onSelect(p.id)}
            role="button"
            tabIndex={0}
            aria-label={`${pad(p.order)} ${t(p.name)}`}
            aria-pressed={isSel}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(p.id);
              }
            }}
          >
            {isSel && <circle r={r + 14} fill="none" stroke="#fff" strokeWidth="2.5" opacity="0.9" />}
            <circle r={r + 6} fill={p.color} opacity="0.22" />
            <circle r={r} fill={p.color2} />
            <circle r={r} fill="url(#gm-bg)" opacity="0.35" />
            <text y="6" textAnchor="middle" fontSize="17" fontWeight="800" fill="#0b0f33" fontFamily="JetBrains Mono Variable, monospace">
              {pad(p.order)}
            </text>
            <text y={r + 30} textAnchor="middle" fontSize="19" fontWeight="600" fill="#eef1ff" fontFamily="Inter Variable, sans-serif">
              {t(p.name)}
              {visited.includes(p.id) ? ' ✓' : ''}
            </text>
            {active === p.id && phase === 'landed' && (
              <text y={-r - 14} textAnchor="middle" fontSize="15" fill="#84f7ff" fontFamily="Inter Variable, sans-serif">
                {t(ui.map.here)}
              </text>
            )}
          </g>
        );
      })}
      {phase !== 'intro' && (
        <g transform={`translate(${shipX} ${shipY}) rotate(${shipAngle})`}>
          <path d="M0 -13 L9 10 L0 5 L-9 10 Z" fill="#fff" stroke="#84f7ff" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}

export function GalaxyMap() {
  const t = useT();
  const { open, reducedMotion, quality, visited, isTouch } = useStore(
    useShallow((s) => ({ open: s.mapOpen, reducedMotion: s.reducedMotion, quality: s.quality, visited: s.visited, isTouch: s.isTouch })),
  );
  const [selected, setSelected] = useState<PlanetId | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const prevFocus = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    prevFocus.current = document.activeElement;
    closeBtn.current?.focus();
    return () => {
      const el = prevFocus.current as HTMLElement | null;
      el?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  const close = () => setState({ mapOpen: false });
  const fly = (id: PlanetId) => {
    close();
    void goToPlanet(id);
  };

  // keep keyboard focus inside the dialog
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' || !dialog.current) return;
    const items = dialog.current.querySelectorAll<HTMLElement>('button, a[href], input, [tabindex="0"]');
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-stretch justify-center bg-[#080b2b]/60 p-2 backdrop-blur-sm md:items-center md:p-6" onClick={(e) => e.target === e.currentTarget && close()}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="galaxy-map-title"
        onKeyDown={onKeyDown}
        className="glass-strong rise flex max-h-full w-full max-w-6xl flex-col overflow-hidden rounded-3xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 md:px-7">
          <div>
            <h2 id="galaxy-map-title" className="font-display text-2xl font-bold text-white md:text-3xl">
              {t(ui.map.title)}
            </h2>
            <p className="mt-1 text-sm text-[#c9d2ff]">{t(ui.map.subtitle)}</p>
          </div>
          <button ref={closeBtn} type="button" className="btn btn-soft btn-icon" aria-label={t(ui.map.close)} onClick={close}>
            <IconClose />
          </button>
        </header>

        <div className="scroll-soft grid min-h-0 flex-1 gap-0 overflow-y-auto md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:overflow-hidden">
          <div className="relative hidden min-h-[320px] p-4 md:block">
            <MapSvg selected={selected} onSelect={setSelected} />
          </div>

          <div className="scroll-soft min-h-0 space-y-2 overflow-y-auto border-white/10 p-4 md:border-l md:p-5">
            <ol className="space-y-2">
              {PLANETS.map((p) => {
                const isSel = selected === p.id;
                return (
                  <li key={p.id}>
                    <div
                      className={`rounded-2xl border p-3 transition-colors ${isSel ? 'border-white/50 bg-white/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'}`}
                      onMouseEnter={() => setSelected(p.id)}
                    >
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full font-mono text-xs font-bold text-[#0b0f33]" style={{ background: p.color2, boxShadow: `0 0 16px ${p.color}88` }}>
                          {pad(p.order)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-2 font-semibold text-white">
                            {t(p.name)}
                            {visited.includes(p.id) && (
                              <span className="chip !py-0.5 !text-[10px] text-[#7cf0c8]">
                                <IconCheck size={12} /> {t(ui.map.visited)}
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-[#b9c3f5]">{t(p.teaser)}</p>
                        </div>
                        <div className="flex shrink-0 gap-1.5">
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => fly(p.id)} aria-label={`${t(ui.map.fly)} — ${t(p.name)}`}>
                            <IconRocket size={14} /> <span className="hidden sm:inline">{t(ui.map.fly)}</span>
                          </button>
                          <button type="button" className="btn btn-soft btn-sm" onClick={() => openClassic(p.section)} aria-label={`${t(ui.map.read)} — ${t(p.name)}`}>
                            <IconBook size={14} /> <span className="hidden sm:inline">{t(ui.map.read)}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="grid gap-2 pt-2 sm:grid-cols-2">
              <button type="button" className="btn btn-warm" onClick={() => { close(); startTour(0); }}>
                <IconPlay size={16} /> {t(ui.map.startTour)}
              </button>
              <button type="button" className="btn btn-soft" onClick={() => openClassic()}>
                <IconBook size={16} /> {t(ui.map.classic)}
              </button>
            </div>

            <details className="group rounded-2xl border border-white/10 bg-white/[0.03] p-2">
              <summary className="cursor-pointer list-none px-3 py-2 text-sm font-semibold text-white">{t(ui.map.settings)}</summary>
              <Toggle label={t(ui.map.reduceMotion)} checked={reducedMotion} onChange={(v) => setState({ reducedMotion: v })} />
              <Toggle label={t(ui.map.graphics)} checked={quality === 'high'} onChange={(v) => setState({ quality: v ? 'high' : 'low' })} />
              <button type="button" className="w-full rounded-xl px-3 py-2 text-left text-sm text-[#84f7ff] hover:bg-white/5" onClick={() => restartTutorial()}>
                {t(ui.hud.tutorialAgain)}
              </button>
            </details>

            {!isTouch && (
              <details className="rounded-2xl border border-white/10 bg-white/[0.03] p-2">
                <summary className="cursor-pointer list-none px-3 py-2 text-sm font-semibold text-white">{t(ui.map.controls)}</summary>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-3 pb-2 text-sm text-[#d5dbff]">
                  <dt><kbd className="keycap">W</kbd> <kbd className="keycap">A</kbd> <kbd className="keycap">S</kbd> <kbd className="keycap">D</kbd> / ↑←↓→</dt>
                  <dd>{t(ui.map.keys.move)}</dd>
                  <dt><kbd className="keycap">Space</kbd></dt>
                  <dd>{t(ui.map.keys.boost)}</dd>
                  <dt><kbd className="keycap">E</kbd></dt>
                  <dd>{t(ui.map.keys.explore)}</dd>
                  <dt><kbd className="keycap">Esc</kbd></dt>
                  <dd>{t(ui.map.keys.back)}</dd>
                  <dt><kbd className="keycap">M</kbd></dt>
                  <dd>{t(ui.map.keys.map)}</dd>
                  <dt><kbd className="keycap">T</kbd></dt>
                  <dd>{t(ui.map.keys.tour)}</dd>
                  <dt>{t(ui.map.keys.mouseDrag)}</dt>
                  <dd>{t(ui.map.keys.look)}</dd>
                  <dt>{t(ui.map.keys.wheel)}</dt>
                  <dd>{t(ui.map.keys.zoom)}</dd>
                </dl>
              </details>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
