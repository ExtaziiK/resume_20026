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
  teaser: L10n;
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
    teaser: { en: 'Who I am — profile, role and focus.', fr: 'Qui je suis — profil, poste et spécialités.' },
    orbit: { angle: -20, radius: 72, y: 2 },
    radius: 7.5,
    color: '#3d8bff',
    color2: '#2de2e6',
    body: {
      seed: 11,
      detail: 6,
      amp: 0.075,
      freq: 1.25,
      sea: 0.02,
      bands: [
        { t: 0, color: '#2f62f5' },
        { t: 0.3, color: '#3d8bff' },
        { t: 0.4, color: '#2bd4e0' },
        { t: 0.58, color: '#6ff0d4' },
        { t: 0.84, color: '#e3fff8' },
      ],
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
    teaser: {
      en: 'Generative AI, Copilot, Power Automate and Python automation.',
      fr: 'IA générative, Copilot, Power Automate et automatisation Python.',
    },
    orbit: { angle: 28, radius: 90, y: -3 },
    radius: 7,
    color: '#a66bff',
    color2: '#ff6fb5',
    body: {
      seed: 23,
      detail: 6,
      amp: 0.065,
      freq: 1.6,
      bands: [
        { t: 0, color: '#5a35d6' },
        { t: 0.32, color: '#7d55ff' },
        { t: 0.5, color: '#ab7bff' },
        { t: 0.66, color: '#ff7cc6' },
        { t: 0.86, color: '#ffd6ef' },
      ],
    },
    frontOffset: 28,
    section: 'ai',
  },
  {
    id: 'cloud',
    order: 3,
    name: { en: 'Cloud Planet', fr: 'Planète Cloud' },
    short: { en: 'Cloud', fr: 'Cloud' },
    theme: { en: 'Multi-cloud engineering', fr: 'Ingénierie multi-cloud' },
    teaser: {
      en: 'Enterprise cloud environments on AWS, Azure and GCP.',
      fr: "Environnements cloud d'entreprise sur AWS, Azure et GCP.",
    },
    orbit: { angle: 80, radius: 104, y: 4 },
    radius: 7.5,
    color: '#2de2e6',
    color2: '#4cc9ff',
    body: {
      seed: 37,
      detail: 6,
      amp: 0.055,
      freq: 1.15,
      sea: 0.05,
      bands: [
        { t: 0, color: '#2077e0' },
        { t: 0.3, color: '#3fb6ff' },
        { t: 0.42, color: '#33e0e3' },
        { t: 0.62, color: '#a6f6ff' },
        { t: 0.84, color: '#ffffff' },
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
    teaser: { en: 'Kubernetes, Terraform, Ansible and CI/CD pipelines.', fr: 'Kubernetes, Terraform, Ansible et pipelines CI/CD.' },
    orbit: { angle: 132, radius: 112, y: -2 },
    radius: 7,
    color: '#ff8a3d',
    color2: '#ff5e5b',
    body: {
      seed: 41,
      detail: 6,
      amp: 0.09,
      freq: 1.45,
      bands: [
        { t: 0, color: '#c23a26' },
        { t: 0.3, color: '#ff5f3d' },
        { t: 0.5, color: '#ff8a3d' },
        { t: 0.68, color: '#ffb760' },
        { t: 0.86, color: '#ffe2a8' },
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
    teaser: {
      en: 'Troubleshooting, incident management and monitoring.',
      fr: 'Dépannage, gestion des incidents et supervision.',
    },
    orbit: { angle: 185, radius: 118, y: 3 },
    radius: 7.5,
    color: '#3ee6a0',
    color2: '#3d8bff',
    body: {
      seed: 53,
      detail: 6,
      amp: 0.07,
      freq: 1.35,
      sea: 0.0,
      bands: [
        { t: 0, color: '#2357d8' },
        { t: 0.3, color: '#3d8bff' },
        { t: 0.42, color: '#27c277' },
        { t: 0.6, color: '#5ef0b0' },
        { t: 0.84, color: '#e9fff4' },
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
    teaser: {
      en: 'Four roles, from technical support to AI & automation.',
      fr: "Quatre postes, du support technique à l'IA et l'automatisation.",
    },
    orbit: { angle: 238, radius: 124, y: -2 },
    radius: 7.8,
    color: '#ffb347',
    color2: '#ff6fb5',
    body: {
      seed: 67,
      detail: 6,
      amp: 0.06,
      freq: 1.1,
      bands: [
        { t: 0, color: '#7a6cff' },
        { t: 0.3, color: '#ff8fc7' },
        { t: 0.48, color: '#ffb36b' },
        { t: 0.64, color: '#ffe08a' },
        { t: 0.82, color: '#86f2cf' },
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
    teaser: {
      en: 'Degrees, certification, languages and interests.',
      fr: "Diplômes, certification, langues et centres d'intérêt.",
    },
    orbit: { angle: 290, radius: 118, y: 3 },
    radius: 6.5,
    color: '#ffd166',
    color2: '#b69cff',
    body: {
      seed: 79,
      detail: 6,
      amp: 0.06,
      freq: 1.5,
      bands: [
        { t: 0, color: '#6f52e8' },
        { t: 0.32, color: '#a98bff' },
        { t: 0.5, color: '#ffc861' },
        { t: 0.68, color: '#ffd166' },
        { t: 0.86, color: '#fff2c4' },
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
    teaser: { en: 'Email, LinkedIn, phone — and the resume.', fr: 'E-mail, LinkedIn, téléphone — et le CV.' },
    orbit: { angle: 340, radius: 150, y: 0 },
    radius: 6.5,
    color: '#ff7a6b',
    color2: '#ff8fc7',
    body: {
      seed: 97,
      detail: 6,
      amp: 0.06,
      freq: 1.4,
      bands: [
        { t: 0, color: '#d94f7a' },
        { t: 0.32, color: '#ff7a6b' },
        { t: 0.5, color: '#ff8fc7' },
        { t: 0.68, color: '#ffb199' },
        { t: 0.86, color: '#ffe6ee' },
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
