import { useCallback, useEffect, useState } from 'react';
import type { L10n } from '../data/types';
import { useStore } from '../state/store';

export const useLang = () => useStore((s) => s.lang);

/** Pick the current language from an L10n value. */
export function useT() {
  const lang = useLang();
  return useCallback((v: L10n) => v[lang], [lang]);
}

export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** True below the mobile breakpoint used by the planet panel (see systems/frames.ts). */
export const useIsMobile = () => useMediaQuery('(max-width: 767px)');

/** Runs `fn` on every animation frame while mounted (for HUD values read from runtime state). */
export function useRaf(fn: (t: number) => void, active = true) {
  useEffect(() => {
    if (!active) return;
    let id = 0;
    const loop = (t: number) => {
      fn(t);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
}

/** Blur a button after a mouse click so keyboard flight keys keep working (keeps focus rings for keyboard users). */
export function blurOnMouse(e: { detail: number; currentTarget: HTMLElement }) {
  if (e.detail > 0) e.currentTarget.blur();
}
