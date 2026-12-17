import { useRef, type PointerEvent } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { ui } from '../data/ui';
import { input } from '../state/runtime';
import { getState, useStore } from '../state/store';
import { takeManualControl } from '../systems/director';
import { useT } from './hooks';

const R = 44;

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
      className="glass pointer-events-auto relative h-[120px] w-[120px] touch-none select-none rounded-full"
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
      <span className="absolute inset-4 rounded-full border border-white/[0.08]" />
      <div
        ref={knob}
        className="absolute h-[52px] w-[52px] rounded-full bg-[#eef0f4] shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
        style={{ left: 'calc(50% - 26px)', top: 'calc(50% - 26px)' }}
      />
    </div>
  );
}

/** Virtual joystick and boost button for touch screens; landing uses the button in the bottom bar. */
export function MobileControls() {
  const t = useT();
  const { isTouch, phase, mapOpen, classicOpen } = useStore(
    useShallow((s) => ({ isTouch: s.isTouch, phase: s.phase, mapOpen: s.mapOpen, classicOpen: s.classic.open })),
  );
  if (!isTouch || phase !== 'flying' || mapOpen || classicOpen) return null;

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
      <button
        type="button"
        className="glass pointer-events-auto grid h-[76px] w-[76px] touch-none select-none place-items-center rounded-full text-[12px] font-semibold uppercase tracking-[0.08em] text-[#e8ebf0] active:scale-95 active:bg-white/15"
        onPointerDown={boostOn}
        onPointerUp={boostOff}
        onPointerCancel={boostOff}
        onLostPointerCapture={boostOff}
        onContextMenu={(e) => e.preventDefault()}
      >
        {t(ui.hud.boost)}
      </button>
    </div>
  );
}
