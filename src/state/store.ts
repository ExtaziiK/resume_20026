import { create } from 'zustand';
import type { Lang, PlanetId } from '../data/types';

/**
 * Discrete application state (what the UI renders from).
 * Per-frame values (ship pose, camera rig, input) live in ./runtime.ts
 * so that flying never triggers React re-renders.
 *
 * Phase machine:
 *   intro → launching → flying ⇄ (autopilot) → landing → landed → takingOff → flying
 * landing and takingOff are GSAP timelines that can be reversed.
 */
export type Phase = 'intro' | 'launching' | 'flying' | 'landing' | 'landed' | 'takingOff';
export type NavMode = 'manual' | 'guided';
export type Quality = 'high' | 'low';

export interface Toast {
  id: number;
  text: string;
}

export interface AppState {
  lang: Lang;
  phase: Phase;
  mode: NavMode;
  /** Planet the ship is close enough to explore. */
  focused: PlanetId | null;
  /** Planet being landed on / currently landed on / taking off from. */
  active: PlanetId | null;
  /** Planet the autopilot is flying to. */
  autopilot: PlanetId | null;
  /** Up to three nearest planets, for the HUD. */
  nearby: { id: PlanetId; dist: number }[];
  tourIndex: number;
  tourFinished: boolean;
  visited: PlanetId[];
  mapOpen: boolean;
  classic: { open: boolean; section: string | null };
  tutorial: number | null;
  reducedMotion: boolean;
  quality: Quality;
  careerStep: number;
  toast: Toast | null;
  sceneReady: boolean;
  sceneFailed: boolean;
  isTouch: boolean;
  boundary: boolean;
}

const prefersReduced =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const coarse =
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0);

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('km-lang');
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    /* storage unavailable */
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

function initialQuality(): Quality {
  if (typeof window === 'undefined') return 'high';
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const weakCpu = (navigator.hardwareConcurrency ?? 8) <= 4;
  return coarse && (small || weakCpu) ? 'low' : 'high';
}

export const useStore = create<AppState>(() => ({
  lang: initialLang(),
  phase: 'intro',
  mode: 'manual',
  focused: null,
  active: null,
  autopilot: null,
  nearby: [],
  tourIndex: 0,
  tourFinished: false,
  visited: [],
  mapOpen: false,
  classic: { open: typeof window !== 'undefined' && window.location.hash === '#resume', section: null },
  tutorial: null,
  reducedMotion: !!prefersReduced,
  quality: initialQuality(),
  careerStep: 3,
  toast: null,
  sceneReady: false,
  sceneFailed: false,
  isTouch: !!coarse,
  boundary: false,
}));

export const getState = useStore.getState;
export const setState = useStore.setState;

let toastId = 0;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function showToast(text: string, ms = 2600) {
  toastId += 1;
  const id = toastId;
  setState({ toast: { id, text } });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (getState().toast?.id === id) setState({ toast: null });
  }, ms);
}

export function setLang(lang: Lang) {
  setState({ lang });
  try {
    localStorage.setItem('km-lang', lang);
  } catch {
    /* ignore */
  }
}

export function openClassic(section: string | null = null) {
  setState({ classic: { open: true, section }, mapOpen: false });
}

export function closeClassic() {
  setState({ classic: { open: false, section: null } });
  if (window.location.hash === '#resume') history.replaceState(null, '', window.location.pathname + window.location.search);
}

export function markVisited(id: PlanetId) {
  const { visited } = getState();
  if (!visited.includes(id)) setState({ visited: [...visited, id] });
}
