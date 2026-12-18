import { Vector3 } from 'three';
import { dirFromLatLon } from '../lib/math';
import { PLANET_COLORS, shade } from './palette';
import { PLANET_BY_ID } from './planets';
import type { L10n, PlanetId } from './types';

/** Career stations brighten towards the present: pale sand → the planet's full gold for the current role. */
const GOLD = PLANET_COLORS.career;
const CAREER_TONES = [shade(GOLD, 0.86, 0.45), shade(GOLD, 0.78, 0.6), shade(GOLD, 0.7, 0.8), GOLD];

/**
 * Named points of interest on planets, in planet-local space (front = +Z).
 * Used to place 3D structures AND to project HTML labels onto them, so the
 * labels always sit on the right structure.
 */
export interface Anchor {
  key: string;
  planet: PlanetId;
  /** Where the structure stands / floats. */
  pos: Vector3;
  /** Where its label should appear (usually above the structure). */
  label: Vector3;
  text: L10n;
  color: string;
}

const R = (id: PlanetId) => PLANET_BY_ID[id].radius;
const at = (id: PlanetId, lat: number, lon: number, dist: number) => dirFromLatLon(lat, lon).multiplyScalar(R(id) * dist);
const s = (en: string, fr = en): L10n => ({ en, fr });

function anchor(planet: PlanetId, key: string, pos: Vector3, labelLift: number, text: L10n, color: string): Anchor {
  const label = pos.clone().add(pos.clone().normalize().multiplyScalar(labelLift));
  return { key, planet, pos, label, text, color };
}

export const ANCHORS: Anchor[] = [
  // Cloud — three floating regions
  anchor('cloud', 'aws', at('cloud', 10, -58, 1.95), 3.2, s('AWS'), '#ff9f43'),
  anchor('cloud', 'azure', at('cloud', -30, 0, 1.95), 3.0, s('Azure'), '#4d8dff'),
  anchor('cloud', 'gcp', at('cloud', 10, 58, 1.95), 3.2, s('GCP'), '#3ee6a0'),

  // Career — four stations rising from left to right
  anchor('career', 'support', at('career', -6, -75, 1.85), 3.6, s('2021 · Support Engineer'), CAREER_TONES[0]),
  anchor('career', 'lead', at('career', 6, -36, 1.95), 4.2, s('2022 · Lead Support Engineer'), CAREER_TONES[1]),
  anchor('career', 'senior-cloud', at('career', 18, 36, 1.95), 5.0, s('2023 · Senior Cloud Support Engineer'), CAREER_TONES[2]),
  anchor('career', 'design-support', at('career', 30, 75, 1.9), 6.2, s('2026 · Design Support Engineer'), CAREER_TONES[3]),

  // AI & Automation — three connected hubs
  anchor('ai', 'ai', at('ai', 30, -50, 1.02), 3.6, s('Generative AI', 'IA générative'), '#ff6fb5'),
  anchor('ai', 'automation', at('ai', 14, 8, 1.02), 3.1, s('Automation', 'Automatisation'), '#ffb347'),
  anchor('ai', 'engineering', at('ai', 32, 55, 1.02), 3.4, s('Engineering tools', "Outils d'ingénierie"), '#2de2e6'),

  // DevOps
  anchor('devops', 'cluster', at('devops', 24, -42, 1.03), 2.8, s('Containers', 'Conteneurs'), '#4cc9ff'),
  anchor('devops', 'pipeline', at('devops', 16, 30, 1.03), 2.9, s('CI/CD pipeline', 'Pipeline CI/CD'), '#ffd166'),

  // Engineering
  anchor('engineering', 'datacenter', at('engineering', 22, -48, 1.03), 2.4, s('Data centers'), '#5ef0b0'),
  anchor('engineering', 'monitoring', at('engineering', 28, 42, 1.03), 4.4, s('Monitoring', 'Supervision'), '#ff7a6b'),
  anchor('engineering', 'dashboard', at('engineering', 46, -6, 1.42), 1.6, s('Dashboards', 'Tableaux de bord'), '#4d8dff'),

  // Education — floating monuments
  anchor('education', 'master', at('education', 26, -45, 1.4), 2.6, s("Master's", 'Master'), '#ffd166'),
  anchor('education', 'licence', at('education', 6, 10, 1.42), 2.0, s("Bachelor's", 'Licence'), '#b69cff'),
  anchor('education', 'aws-cert', at('education', 28, 52, 1.4), 2.2, s('AWS certified', 'Certifié AWS'), '#ff9f43'),

  // Contact
  anchor('contact', 'beacon', at('contact', 34, -32, 1.02), 5.6, s('Beacon', 'Balise'), '#ff7a6b'),
  anchor('contact', 'station', at('contact', 20, 40, 1.02), 2.8, s('Comms station', 'Station de communication'), '#ff8fc7'),

  // Identity
  anchor('identity', 'monument', at('identity', 34, -22, 1.02), 6.6, s('Kader Mehri'), '#2de2e6'),
];

export const anchorsOf = (planet: PlanetId) => ANCHORS.filter((a) => a.planet === planet);
export const anchorOf = (planet: PlanetId, key: string) => ANCHORS.find((a) => a.planet === planet && a.key === key)!;

/** Career anchor keys, in timeline order (matches resume.experiences). */
export const CAREER_KEYS = ['support', 'lead', 'senior-cloud', 'design-support'];
