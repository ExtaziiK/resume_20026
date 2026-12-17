import { useRef, type PointerEvent } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { PLANET_BY_ID } from '../data/planets';
import { ui } from '../data/ui';
import { input } from '../state/runtime';
import { getState, useStore } from '../state/store';
import { explore, takeManualControl } from '../systems/director';
import { useT } from './hooks';

const R = 46;

function Joystick() {
  const t = useT();
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);

  const update = (e: PointerEvent<HTMLDivElement>) => {
    const el = base.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > R) {
      dx *= R / len;
      dy *= R / len;
    }
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
    let nx = dx / R;
    let ny = -dy / R;
    const mag = Math.hypot(nx, ny);
    if (mag < 0.14) {
      nx = 0;
      ny = 0;
    }
    input.joyX = nx;
    input.joyY = ny;
    if (mag > 0.3 && getState().autopilot) takeManualControl();
  };
  const end = () => {
    active.current = null;
    input.joyX = 0;
    input.joyY = 0;
    if (knob.current) knob.current.style.transform = '';
  };

  return (
    <div
      ref={base}
      className="glass pointer-events-auto relative h-[124px] w-[124px] touch-none select-none rounded-full"
      aria-label={t(ui.hud.joystick)}
      role="img"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        active.current = e.pointerId;
        update(e);
      }}
      onPointerMove={(e) => {
        if (active.current === e.pointerId) update(e);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      <span className="absolute inset-3 rounded-full border border-white/10" />
      <span className="absolute left-1/2 top-2 -translate-x-1/2 text-[10px] text-white/40">▲</span>
      <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-white/40">▼</span>
      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-white/40">◀</span>
      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-white/40">▶</span>
      <div
        ref={knob}
        className="absolute h-14 w-14 rounded-full"
        style={{
          left: 'calc(50% - 28px)',
          top: 'calc(50% - 28px)',
          background: 'radial-gradient(circle at 35% 30%, #ffffff, #93b7ff 55%, #6a5cff)',
          boxShadow: '0 6px 20px -4px rgba(120,160,255,0.8)',
        }}
      />
    </div>
  );
}

/** Virtual joystick, boost and explore buttons for touch screens. */
export function MobileControls() {
  const t = useT();
  const { isTouch, phase, focused, autopilot, mapOpen, classicOpen } = useStore(
    useShallow((s) => ({ isTouch: s.isTouch, phase: s.phase, focused: s.focused, autopilot: s.autopilot, mapOpen: s.mapOpen, classicOpen: s.classic.open })),
  );
  if (!isTouch || phase !== 'flying' || mapOpen || classicOpen) return null;
  const canExplore = !!focused && !autopilot;
  const p = focused ? PLANET_BY_ID[focused] : null;

  const boostOn = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    input.touchBoost = true;
  };
  const boostOff = () => {
    input.touchBoost = false;
  };

  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-[12] flex items-end justify-between px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <Joystick />
      <div className="pointer-events-auto flex flex-col items-end gap-3">
        <button
          type="button"
          className="grid h-[72px] w-[72px] place-items-center rounded-full font-display text-[11px] font-bold uppercase tracking-wider text-[#0b0f33] transition-opacity"
          style={{
            background: canExplore ? `radial-gradient(circle at 35% 30%, #fff, ${p?.color2 ?? '#84f7ff'})` : 'rgba(255,255,255,0.12)',
            color: canExplore ? '#0b0f33' : 'rgba(255,255,255,0.45)',
            boxShadow: canExplore ? `0 0 28px ${p?.color2 ?? '#84f7ff'}` : undefined,
          }}
          disabled={!canExplore}
          onClick={() => explore()}
        >
          {t(ui.hud.explore)}
        </button>
        <button
          type="button"
          className="glass grid h-[88px] w-[88px] touch-none select-none place-items-center rounded-full font-display text-xs font-bold uppercase tracking-wider text-[#ffd166] active:scale-95"
          onPointerDown={boostOn}
          onPointerUp={boostOff}
          onPointerCancel={boostOff}
          onLostPointerCapture={boostOff}
          onContextMenu={(e) => e.preventDefault()}
        >
          {t(ui.hud.boost)}
        </button>
      </div>
    </div>
  );
}
