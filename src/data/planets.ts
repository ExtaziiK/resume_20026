import { HUES, light, planetBands, toneFor } from './palette';
import type { L10n, PlanetId } from './types';

export interface PlanetBodyStyle {
  seed: number;
  /** Icosphere subdivision (higher = more facets). */
  detail: number;
  /** Terrain displacement amplitude, as a fraction of the radius. */
  amp: number;
  /** Terrain noise frequency. */
  freq: number;
  /** Noise level under which terrain is flattened into a "sea". */
  sea?: number;
  /** Height bands, low → high. `t` is the normalized height where the band starts. */
  bands: { t: number; color: string }[];
}

export interface PlanetDef {
  id: PlanetId;
  /** 1-based order in the guided tour. */
  order: number;
  name: L10n;
  short: L10n;
  theme: L10n;
  /** Orbit angle (degrees) and radius around the galactic core, plus height. */
  orbit: { angle: number; radius: number; y: number };
  radius: number;
  color: string;
  color2: string;
  body: PlanetBodyStyle;
  /** Rotation (degrees) of the planet's "front" away from the core direction. */
  frontOffset: number;
  /** Outer extent of solid decorations, in planet radii (autopilot clearance). */
  outer?: number;
  /** How much space (in planet radii) the landed close-up must keep in frame. */
  frameExtent?: number;
  /** Camera elevation (degrees) for the landed close-up. */
  viewElevation?: number;
  /** Section of the classic resume view that holds the same information. */
  section: string;
}

export const PLANETS: PlanetDef[] = [
  {
    id: 'identity',
    order: 1,
    name: { en: 'Identity Planet', fr: 'Planète Identité' },
    short: { en: 'Identity', fr: 'Identité' },
    theme: { en: 'Personal identity', fr: 'Identité personnelle' },
    orbit: { angle: -20, radius: 72, y: 2 },
    radius: 7.5,
    color: HUES.blue,
    color2: light(HUES.blue),
    body: {
      seed: 11,
      detail: 6,
      amp: 0.075,
      freq: 1.25,
      sea: 0.02,
      bands: planetBands(HUES.blue, [0, 0.3, 0.4, 0.58, 0.84]),
    },
    frontOffset: 32,
    section: 'profile',
  },
  {
    id: 'ai',
    order: 2,
    name: { en: 'AI & Automation Planet', fr: 'Planète IA & Automatisation' },
    short: { en: 'AI & Automation', fr: 'IA & Automatisation' },
    theme: { en: 'Artificial intelligence & automation', fr: 'Intelligence artificielle & automatisation' },
    orbit: { angle: 28, radius: 90, y: -3 },
    radius: 7,
    color: HUES.violet,
    color2: light(HUES.violet),
    body: {
      seed: 23,
      detail: 6,
      amp: 0.065,
      freq: 1.6,
      bands: planetBands(HUES.violet, [0, 0.32, 0.5, 0.66, 0.86]),
    },
    frontOffset: 28,
    // its wide orbit ring needs more room than the default frame
    frameExtent: 1.95,
    section: 'ai',
  },
  {
    id: 'cloud',
    order: 3,
    name: { en: 'Cloud Planet', fr: 'Planète Cloud' },
    short: { en: 'Cloud', fr: 'Cloud' },
    theme: { en: 'Multi-cloud engineering', fr: 'Ingénierie multi-cloud' },
    orbit: { angle: 80, radius: 104, y: 4 },
    radius: 7.5,
    color: HUES.teal,
    color2: light(HUES.teal),
    body: {
      seed: 37,
      detail: 6,
      amp: 0.055,
      freq: 1.15,
      sea: 0.05,
      bands: planetBands(HUES.teal, [0, 0.3, 0.42, 0.62, 0.84]),
    },
    frontOffset: 30,
    outer: 2.25,
    frameExtent: 2.15,
    section: 'cloud',
  },
  {
    id: 'devops',
    order: 4,
    name: { en: 'DevOps Planet', fr: 'Planète DevOps' },
    short: { en: 'DevOps', fr: 'DevOps' },
    theme: { en: 'Infrastructure & automation', fr: 'Infrastructure & automatisation' },
    orbit: { angle: 132, radius: 112, y: -2 },
    radius: 7,
    color: HUES.coral,
    color2: light(HUES.coral),
    body: {
      seed: 41,
      detail: 6,
      amp: 0.09,
      freq: 1.45,
      bands: planetBands(HUES.coral, [0, 0.3, 0.5, 0.68, 0.86]),
    },
    frontOffset: 30,
    frameExtent: 1.8,
    section: 'devops',
  },
  {
    id: 'engineering',
    order: 5,
    name: { en: 'Engineering Planet', fr: 'Planète Ingénierie' },
    short: { en: 'Engineering', fr: 'Ingénierie' },
    theme: { en: 'Technical support & enterprise engineering', fr: "Support technique & ingénierie d'entreprise" },
    orbit: { angle: 185, radius: 118, y: 3 },
    radius: 7.5,
    color: HUES.blue,
    color2: light(HUES.blue),
    body: {
      seed: 53,
      detail: 6,
      amp: 0.07,
      freq: 1.35,
      sea: 0.0,
      bands: planetBands(HUES.blue, [0, 0.3, 0.42, 0.6, 0.84]),
    },
    frontOffset: 30,
    section: 'engineering',
  },
  {
    id: 'career',
    order: 6,
    name: { en: 'Career Planet', fr: 'Planète Carrière' },
    short: { en: 'Career', fr: 'Carrière' },
    theme: { en: 'Professional experience', fr: 'Expérience professionnelle' },
    orbit: { angle: 238, radius: 124, y: -2 },
    radius: 7.8,
    color: HUES.amber,
    color2: light(HUES.amber),
    body: {
      seed: 67,
      detail: 6,
      amp: 0.06,
      freq: 1.1,
      bands: planetBands(HUES.amber, [0, 0.3, 0.48, 0.64, 0.82]),
    },
    frontOffset: 26,
    outer: 2.25,
    frameExtent: 2.35,
    viewElevation: 22,
    section: 'experience',
  },
  {
    id: 'education',
    order: 7,
    name: { en: 'Education Planet', fr: 'Planète Formation' },
    short: { en: 'Education', fr: 'Formation' },
    theme: { en: 'Education & certifications', fr: 'Formation & certifications' },
    orbit: { angle: 290, radius: 118, y: 3 },
    radius: 6.5,
    color: HUES.violet,
    color2: light(HUES.violet),
    body: {
      seed: 79,
      detail: 6,
      amp: 0.06,
      freq: 1.5,
      bands: planetBands(HUES.violet, [0, 0.32, 0.5, 0.68, 0.86]),
    },
    frontOffset: 30,
    frameExtent: 1.95,
    section: 'education',
  },
  {
    id: 'contact',
    order: 8,
    name: { en: 'Contact Planet', fr: 'Planète Contact' },
    short: { en: 'Contact', fr: 'Contact' },
    theme: { en: 'Connect with me', fr: 'Me contacter' },
    orbit: { angle: 340, radius: 150, y: 0 },
    radius: 6.5,
    color: HUES.coral,
    color2: light(HUES.coral),
    body: {
      seed: 97,
      detail: 6,
      amp: 0.06,
      freq: 1.4,
      bands: planetBands(HUES.coral, [0, 0.32, 0.5, 0.68, 0.86]),
    },
    frontOffset: 30,
    frameExtent: 1.85,
    section: 'contact',
  },
];

export const PLANET_BY_ID = Object.fromEntries(PLANETS.map((p) => [p.id, p])) as Record<PlanetId, PlanetDef>;

/** Repaints a decoration colour in the planet's hue (see palette.ts). */
export const planetTone = (id: PlanetId) => toneFor(PLANET_BY_ID[id].color);

/** Order of the guided tour. */
export const TOUR: PlanetId[] = PLANETS.map((p) => p.id);

/** The launch pad where the ship waits before the adventure starts. */
export const DOCK = { position: [41, -2.2, 32] as [number, number, number], radius: 3.4 };

/** Galactic core (decorative sun) */
export const CORE = { radius: 10, clearance: 44 };

/** Soft world boundary (distance from the core on the XZ plane). */
export const WORLD_RADIUS = 215;
