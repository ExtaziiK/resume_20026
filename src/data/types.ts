export type Lang = 'en' | 'fr';

/** A string available in every supported language. */
export interface L10n {
  en: string;
  fr: string;
}

export type PlanetId =
  | 'identity'
  | 'ai'
  | 'cloud'
  | 'devops'
  | 'engineering'
  | 'career'
  | 'education'
  | 'contact';

export interface Experience {
  id: string;
  title: L10n;
  company: string;
  period: L10n;
  /** Year shown on the 3D timeline. */
  year: string;
  current?: boolean;
  bullets: Bullet[];
}

export interface Bullet {
  text: L10n;
  /** Optional nested details (e.g. Server / Web / Client). */
  sub?: { label: L10n; text: L10n }[];
}

export interface SkillGroup {
  id: string;
  label: L10n;
  items: L10n[];
}
