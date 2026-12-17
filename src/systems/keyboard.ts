import { useEffect } from 'react';
import { input, resetInput } from '../state/runtime';
import { getState, setState } from '../state/store';
import { endTour, escapeAction, explore, startTour, takeManualControl } from './director';

// Physical key positions: on AZERTY keyboards KeyW/KeyA are labelled Z/Q.
const FORWARD = ['KeyW', 'ArrowUp'];
const BACK = ['KeyS', 'ArrowDown'];
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const BOOST = ['Space', 'ShiftLeft', 'ShiftRight'];
const MOVE = new Set([...FORWARD, ...BACK, ...LEFT, ...RIGHT]);

function isEditable(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

function isActivatable(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute?.('role') === 'button');
}

/** Global keyboard controls for flight and navigation. */
export function useKeyboardControls() {
  useEffect(() => {
    const down = new Set<string>();
    const any = (codes: string[]) => codes.some((c) => down.has(c));
    const sync = () => {
      input.keyThrust = (any(FORWARD) ? 1 : 0) - (any(BACK) ? 1 : 0);
      input.keyTurn = (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0);
      input.keyBoost = any(BOOST);
    };

    const onDown = (e: KeyboardEvent) => {
      if (isEditable(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      const s = getState();

      if (e.code === 'Escape') {
        e.preventDefault();
        escapeAction();
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        if (!s.classic.open) setState({ mapOpen: !s.mapOpen });
        return;
      }
      // Overlays (map, classic view) keep normal keyboard behaviour (scrolling, focus).
      if (s.classic.open || s.mapOpen) return;

      const isMove = MOVE.has(e.code);
      if (isMove || BOOST.includes(e.code)) {
        if (s.phase !== 'intro') e.preventDefault();
        down.add(e.code);
        sync();
        if (isMove && s.autopilot) takeManualControl();
        return;
      }
      if (e.repeat) return;
      if (e.code === 'KeyE' || (e.code === 'Enter' && !isActivatable(e.target))) {
        explore();
        return;
      }
      if (e.code === 'KeyT') {
        if (s.mode === 'guided') endTour();
        else startTour();
      }
    };

    const onUp = (e: KeyboardEvent) => {
      if (down.delete(e.code)) sync();
      if (BOOST.includes(e.code) && getState().phase !== 'intro' && !isEditable(e.target)) e.preventDefault();
    };

    const clear = () => {
      down.clear();
      resetInput();
    };
    const onVisibility = () => {
      if (document.hidden) clear();
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
}
