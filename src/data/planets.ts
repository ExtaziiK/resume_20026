import { light, PLANET_COLORS } from './palette';
import type { L10n, PlanetId } from './types';

/** Ground from height `h` up to the next band. */
export interface TerrainBand {
  /** Terrain height where the band starts, in noise units (about -1 to 1; the landing pad sits at 0). */
  h: number;
  color: string;
  /** A second ground colour, in patches across the band (forest in grassland, rust on basalt...). */
  alt?: string;
}

/**
 * The animated surface that fills a planet's low ground: water with waves and
 * shore foam, glowing lava, pulsing energy, or shimmering ice.
 */
export interface PlanetLiquid {
  kind: 'water' | 'lava' | 'energy' | 'ice';
  /** Terrain height of the surface. Below 0, so the landing pad stays dry. */
  level: number;
  /** Colour at the shore (water, ice) or of the glow (lava, energy). */
  shallow: string;
  /** Colour over the deepest ground (water, ice) or of the cooled crust (lava, energy). */
  deep: string;
  /** Shore foam (water), the hottest lava, energy pulses, frost glints (ice). */
  accent: string;
}

export interface PlanetBodyStyle {
  seed: number;
  /** Icosphere subdivision (higher = more facets). */
  detail: number;
  /** Terrain displacement amplitude, as a fraction of the radius. */
  amp: number;
  /** Terrain noise frequency. */
  freq: number;
  /** Added to the terrain noise: below 0 sinks more of the planet under its liquid. */
  bias?: number;
  /** Height bands, low → high. The first one is the ground under the liquid. */
  bands: TerrainBand[];
  liquid?: PlanetLiquid;
  /** Polar ice over land and sea, from this latitude (degrees) to the south pole. */
  southCap?: { lat: number; color: string };
  /** Spots (lat, lon) kept above the liquid for structures. Surface anchors are kept dry anyway. */
  dry?: [number, number][];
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
    color: PLANET_COLORS.identity,
    color2: light(PLANET_COLORS.identity),
    // Home world: a deep blue ocean round green continents, snowy peaks and a southern ice cap.
    body: {
      seed: 11,
      detail: 6,
      amp: 0.075,
      freq: 1.25,
      bias: -0.06,
      liquid: { kind: 'water', level: -0.06, shallow: '#2f9cf0', deep: '#0b3a80', accent: '#e9f6ff' },
      bands: [
        { h: -1, color: '#3f6f8c' },
        { h: -0.06, color: '#e8d9a6' },
        { h: -0.025, color: '#5aab4b', alt: '#3d8a3b' },
        { h: 0.16, color: '#8b8170', alt: '#7b8f55' },
        { h: 0.3, color: '#a69d90' },
        { h: 0.45, color: '#f4f7fb' },
      ],
      southCap: { lat: -62, color: '#eef4fb' },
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
    color: PLANET_COLORS.ai,
    color2: light(PLANET_COLORS.ai),
    // Crystal world: dark violet ground, pale crystal ridges and glowing pools of energy.
    body: {
      seed: 23,
      detail: 6,
      amp: 0.065,
      freq: 1.6,
      liquid: { kind: 'energy', level: -0.2, shallow: '#8f3dff', deep: '#1d0a45', accent: '#e07bff' },
      bands: [
        { h: -1, color: '#2a1745' },
        { h: -0.2, color: '#b79cf0' },
        { h: -0.16, color: '#3a2961', alt: '#4b2a62' },
        { h: 0.08, color: '#53407d', alt: '#62408a' },
        { h: 0.28, color: '#7d6aa8' },
        { h: 0.5, color: '#d6c8f7' },
      ],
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
    color: PLANET_COLORS.cloud,
    color2: light(PLANET_COLORS.cloud),
    // Sky archipelago: turquoise lagoons, white sand and light green islands under drifting clouds.
    body: {
      seed: 37,
      detail: 6,
      amp: 0.055,
      freq: 1.15,
      liquid: { kind: 'water', level: -0.06, shallow: '#45f0d8', deep: '#0b8fa3', accent: '#ffffff' },
      bands: [
        { h: -1, color: '#5ec4bc' },
        { h: -0.06, color: '#f6f1de' },
        { h: -0.02, color: '#8fdc8a', alt: '#b4eaa9' },
        { h: 0.18, color: '#5cbc72', alt: '#49a866' },
        { h: 0.36, color: '#a6d9b1' },
        { h: 0.5, color: '#e6f6ec' },
      ],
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
    color: PLANET_COLORS.devops,
    color2: light(PLANET_COLORS.devops),
    // Volcanic forge: black basalt and ash split by rivers of glowing lava.
    body: {
      seed: 41,
      detail: 6,
      amp: 0.09,
      freq: 1.45,
      liquid: { kind: 'lava', level: -0.16, shallow: '#ff4a0f', deep: '#2a0a05', accent: '#ffc35c' },
      bands: [
        { h: -1, color: '#3a1408' },
        { h: -0.16, color: '#5c1d10' },
        { h: -0.11, color: '#2e292c', alt: '#3b2b27' },
        { h: 0.12, color: '#474043', alt: '#5a3b30' },
        { h: 0.32, color: '#6e6461' },
        { h: 0.52, color: '#aaa09b' },
      ],
      // server blocks and the half-buried gear
      dry: [
        [-14, -8],
        [44, 8],
        [-8, 38],
        [2, 74],
      ],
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
    color: PLANET_COLORS.engineering,
    color2: light(PLANET_COLORS.engineering),
    // Forest world: meadows and dark forests round blue-green lakes.
    body: {
      seed: 53,
      detail: 6,
      amp: 0.07,
      freq: 1.35,
      liquid: { kind: 'water', level: -0.28, shallow: '#33a7a0', deep: '#11586a', accent: '#e8f7f1' },
      bands: [
        { h: -1, color: '#3f5e4c' },
        { h: -0.28, color: '#a9d474' },
        { h: -0.24, color: '#6ab650', alt: '#8cc85c' },
        { h: 0.05, color: '#3e8a36', alt: '#2e7531' },
        { h: 0.25, color: '#6f7a58' },
        { h: 0.45, color: '#e3e9e0' },
      ],
      // the second data center and the antennas
      dry: [
        [4, -14],
        [-20, 30],
        [40, 70],
        [10, -80],
      ],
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
    color: PLANET_COLORS.career,
    color2: light(PLANET_COLORS.career),
    // Desert: golden dunes and ochre mesas, with a few green oases.
    body: {
      seed: 67,
      detail: 6,
      amp: 0.06,
      freq: 1.1,
      liquid: { kind: 'water', level: -0.3, shallow: '#3bd8c6', deep: '#12808f', accent: '#f2fffb' },
      bands: [
        { h: -1, color: '#2f8580' },
        { h: -0.3, color: '#7bbb58' },
        { h: -0.25, color: '#f2c65a', alt: '#f8db8f' },
        { h: 0.12, color: '#dd9b46', alt: '#e9b062' },
        { h: 0.3, color: '#b96b3b' },
        { h: 0.48, color: '#f3e1bb' },
      ],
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
    color: PLANET_COLORS.education,
    color2: light(PLANET_COLORS.education),
    // Ice world: snowfields, grey rock and frozen lakes that glint.
    body: {
      seed: 79,
      detail: 6,
      amp: 0.06,
      freq: 1.5,
      liquid: { kind: 'ice', level: -0.18, shallow: '#c4e6ff', deep: '#6d9fe0', accent: '#ffffff' },
      bands: [
        { h: -1, color: '#7a98c8' },
        { h: -0.18, color: '#d3e3f8' },
        { h: -0.14, color: '#eef3fc', alt: '#dde7f7' },
        { h: 0.14, color: '#9ba6bf', alt: '#adb7cd' },
        { h: 0.3, color: '#e6ecf8' },
        { h: 0.46, color: '#ffffff' },
      ],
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
    color: PLANET_COLORS.contact,
    color2: light(PLANET_COLORS.contact),
    // Coral reef: pink lagoons round pale sand and coral-pink islands.
    body: {
      seed: 97,
      detail: 6,
      amp: 0.06,
      freq: 1.4,
      liquid: { kind: 'water', level: -0.06, shallow: '#f25c9e', deep: '#7d1a4c', accent: '#fff0f7' },
      bands: [
        { h: -1, color: '#9c3a63' },
        { h: -0.06, color: '#fff0e6' },
        { h: -0.02, color: '#ffd3c2', alt: '#ffc2d2' },
        { h: 0.16, color: '#f7a1b9', alt: '#ff9e8a' },
        { h: 0.34, color: '#e0839f' },
        { h: 0.5, color: '#fff3f8' },
      ],
    },
    frontOffset: 30,
    frameExtent: 1.85,
    section: 'contact',
  },
];

export const PLANET_BY_ID = Object.fromEntries(PLANETS.map((p) => [p.id, p])) as Record<PlanetId, PlanetDef>;

/** Order of the guided tour. */
export const TOUR: PlanetId[] = PLANETS.map((p) => p.id);

/** The launch pad where the ship waits before the adventure starts. */
export const DOCK = { position: [41, -2.2, 32] as [number, number, number], radius: 3.4 };

/** Galactic core (decorative sun) */
export const CORE = { radius: 10, clearance: 44 };

/** Soft world boundary (distance from the core on the XZ plane). */
export const WORLD_RADIUS = 215;
