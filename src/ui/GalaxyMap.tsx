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

const S = 1.95; // svg units per world unit
const HALF = (WORLD_RADIUS + 20) * S;

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-[#e8ebf0] hover:bg-white/[0.05]">
      <span>{label}</span>
      <span className="relative inline-flex">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-5 w-9 rounded-full bg-white/15 transition-colors peer-checked:bg-[#f2f4f7] peer-focus-visible:ring-2 peer-focus-visible:ring-white/60" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-[#c3c8d2] shadow transition-transform peer-checked:translate-x-4 peer-checked:bg-[#0b0d12]" />
      </span>
    </label>
  );
}

function MapSvg({ selected, onSelect }: { selected: PlanetId | null; onSelect: (id: PlanetId) => void }) {
  const t = useT();
  const { active, phase } = useStore(useShallow((s) => ({ active: s.active, phase: s.phase })));
  const orbits = [...new Set(PLANETS.map((p) => p.orbit.radius))];
  const shipX = ship.pos.x * S;
  const shipY = ship.pos.z * S;
  const shipAngle = (Math.atan2(-Math.cos(ship.yaw), -Math.sin(ship.yaw)) * 180) / Math.PI + 90;
  return (
    <svg viewBox={`${-HALF} ${-HALF} ${HALF * 2} ${HALF * 2}`} className="h-full w-full" role="group" aria-label={t(ui.map.title)}>
      <defs>
        <radialGradient id="gm-core">
          <stop offset="0" stopColor="#fffaf2" />
          <stop offset="0.35" stopColor="#fff2de" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff2de" stopOpacity="0" />
        </radialGradient>
      </defs>
      {orbits.map((r) => (
        <circle key={r} r={r * S} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
      ))}
      <circle r={26 * S} fill="url(#gm-core)" />
      <rect x={DOCK.position[0] * S - 5} y={DOCK.position[2] * S - 5} width="10" height="10" rx="2" fill="#c3c8d2" />
      {PLANETS.map((p) => {
        const f = FRAMES[p.id];
        const r = Math.max(9, f.R * S * 1.15);
        const isSel = selected === p.id;
        return (
          <g
            key={p.id}
            transform={`translate(${f.center.x * S} ${f.center.z * S})`}
            className="cursor-pointer"
            onClick={() => onSelect(p.id)}
            role="button"
            tabIndex={0}
            aria-label={t(p.name)}
            aria-pressed={isSel}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(p.id);
              }
            }}
          >
            {isSel && <circle r={r + 10} fill="none" stroke="#fff" strokeWidth="2" opacity="0.9" />}
            <circle r={r} fill={p.color} />
            <text y={r + 28} textAnchor="middle" fontSize="18" fontWeight={isSel ? 600 : 500} fill={isSel ? '#ffffff' : '#a9b0bc'} fontFamily="Inter Variable, sans-serif">
              {t(p.short)}
            </text>
            {active === p.id && phase === 'landed' && (
              <text y={-r - 14} textAnchor="middle" fontSize="15" fill="#ffffff" fontFamily="Inter Variable, sans-serif">
                {t(ui.map.here)}
              </text>
            )}
          </g>
        );
      })}
      {phase !== 'intro' && (
        <g transform={`translate(${shipX} ${shipY}) rotate(${shipAngle})`}>
          <path d="M0 -12 L8 9 L0 4.5 L-8 9 Z" fill="#fff" stroke="#05060a" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

export function GalaxyMap() {
  const t = useT();
  const { open, reducedMotion, quality, visited } = useStore(
    useShallow((s) => ({ open: s.mapOpen, reducedMotion: s.reducedMotion, quality: s.quality, visited: s.visited })),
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
    const items = dialog.current.querySelectorAll<HTMLElement>('button, a[href], input, summary, [tabindex="0"]');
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
    <div
      className="no-print fixed inset-0 z-50 flex items-stretch justify-center bg-[#05060a]/70 p-2 backdrop-blur-sm md:items-center md:p-6"
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="galaxy-map-title"
        onKeyDown={onKeyDown}
        className="glass-strong rise flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4 md:px-6">
          <div>
            <h2 id="galaxy-map-title" className="text-xl font-semibold text-white">
              {t(ui.map.title)}
            </h2>
            <p className="mt-0.5 text-sm text-[#9aa2b0]">{t(ui.map.subtitle)}</p>
          </div>
          <button ref={closeBtn} type="button" className="btn btn-ghost btn-icon -mr-2" aria-label={t(ui.map.close)} onClick={close}>
            <IconClose />
          </button>
        </header>

        <div className="scroll-soft grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:overflow-hidden">
          <div className="relative hidden min-h-[320px] p-5 md:block">
            <MapSvg selected={selected} onSelect={setSelected} />
          </div>

          <div className="scroll-soft min-h-0 overflow-y-auto border-white/[0.07] p-3 md:border-l md:p-4">
            <ol className="divide-y divide-white/[0.06]">
              {PLANETS.map((p) => {
                const isSel = selected === p.id;
                const seen = visited.includes(p.id);
                return (
                  <li key={p.id}>
                    <div
                      className={`flex items-center gap-3 rounded-lg px-2.5 py-2.5 transition-colors ${isSel ? 'bg-white/[0.06]' : 'hover:bg-white/[0.04]'}`}
                      onMouseEnter={() => setSelected(p.id)}
                    >
                      <span className="dot shrink-0" style={{ background: p.color }} />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-[14px] font-medium text-white">
                          {t(p.short)}
                          {seen && (
                            <span className="text-[#808897]" title={t(ui.map.visited)}>
                              <IconCheck size={13} />
                              <span className="sr-only">{t(ui.map.visited)}</span>
                            </span>
                          )}
                        </p>
                        <p className="truncate text-[12px] text-[#808897]">{t(p.theme)}</p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button type="button" className="btn btn-soft btn-sm" onClick={() => fly(p.id)} aria-label={`${t(ui.map.fly)} — ${t(p.name)}`}>
                          <IconRocket size={14} /> <span className="hidden sm:inline">{t(ui.map.fly)}</span>
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => openClassic(p.section)} aria-label={`${t(ui.map.read)} — ${t(p.name)}`}>
                          <IconBook size={14} /> <span className="hidden sm:inline">{t(ui.map.read)}</span>
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="mt-3 grid gap-2 px-1 sm:grid-cols-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  close();
                  startTour(0);
                }}
              >
                <IconPlay size={15} /> {t(ui.map.startTour)}
              </button>
              <button type="button" className="btn btn-soft" onClick={() => openClassic()}>
                <IconBook size={15} /> {t(ui.map.classic)}
              </button>
            </div>

            <details className="mx-1 mt-3 rounded-xl border border-white/[0.07]">
              <summary className="cursor-pointer list-none px-3 py-2.5 text-sm font-medium text-[#c3c9d3] hover:text-white">{t(ui.map.settings)}</summary>
              <div className="px-1 pb-1.5">
                <Toggle label={t(ui.map.reduceMotion)} checked={reducedMotion} onChange={(v) => setState({ reducedMotion: v })} />
                <Toggle label={t(ui.map.graphics)} checked={quality === 'high'} onChange={(v) => setState({ quality: v ? 'high' : 'low' })} />
                <button type="button" className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#e8ebf0] hover:bg-white/[0.05]" onClick={() => {
                    close();
                    restartTutorial();
                  }}
                >
                  {t(ui.hud.tutorialAgain)}
                </button>
              </div>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}
