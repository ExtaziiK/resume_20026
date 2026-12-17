import type { Anchor } from '../data/anchors';
import type { PlanetId } from '../data/types';

/**
 * DOM elements positioned every frame by the 3D ScreenProjector.
 * React renders them once; the projector only writes transforms (no re-renders).
 */
export const overlay = {
  labels: new Map<PlanetId, { root: HTMLElement; dist: HTMLElement | null }>(),
  arrow: null as HTMLElement | null,
  arrowDist: null as HTMLElement | null,
  hotspots: new Map<string, { el: HTMLElement; anchor: Anchor }>(),
};

/** Toggle visibility without touching the DOM when nothing changed. */
export function setVisible(el: HTMLElement, v: boolean) {
  const val = v ? '1' : '0';
  if (el.dataset.visible !== val) el.dataset.visible = val;
}

export function setData(el: HTMLElement, key: string, v: boolean) {
  const val = v ? '1' : '0';
  if (el.dataset[key] !== val) el.dataset[key] = val;
}

/** 1 world unit = 10 m, so the galaxy feels big without huge numbers. */
export function formatDistance(units: number) {
  const m = Math.max(0, units) * 10;
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`;
}
