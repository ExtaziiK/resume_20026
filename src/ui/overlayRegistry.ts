import type { Anchor } from '../data/anchors';
import type { PlanetId } from '../data/types';

/**
 * DOM elements positioned every frame by the 3D ScreenProjector.
 * React renders them once; the projector only writes transforms (no re-renders).
 */
export const overlay = {
  labels: new Map<PlanetId, HTMLElement>(),
  arrow: null as HTMLElement | null,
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
