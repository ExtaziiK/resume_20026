import { TOUR } from '../data/planets';
import type { PlanetId } from '../data/types';
import type { AppState } from '../state/store';

/**
 * Where the visitor is (or should be) heading:
 * the autopilot target, the current tour stop, or the next unexplored planet.
 */
export function destination(s: Pick<AppState, 'autopilot' | 'mode' | 'tourIndex' | 'visited' | 'tourFinished'>): PlanetId | null {
  if (s.autopilot) return s.autopilot;
  if (s.mode === 'guided' && !s.tourFinished) return TOUR[s.tourIndex] ?? null;
  return TOUR.find((id) => !s.visited.includes(id)) ?? null;
}
