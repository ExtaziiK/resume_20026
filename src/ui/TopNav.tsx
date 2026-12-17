import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PLANETS } from '../data/planets';
import { asset, profile } from '../data/resume';
import type { PlanetId } from '../data/types';
import { ui } from '../data/ui';
import { getState, openClassic, setLang, setState, useStore } from '../state/store';
import { endTour, goToPlanet, startExploration, startTour } from '../systems/director';
import { blurOnMouse, useLang, useT } from './hooks';
import {
  IconBook,
  IconChevronDown,
  IconClose,
  IconCompass,
  IconDownload,
  IconLinkedIn,
  IconMail,
  IconMap,
  IconMenu,
  IconPhone,
  IconPlay,
  IconRocket,
} from './icons';

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="km-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#84f7ff" />
          <stop offset="0.5" stopColor="#93b7ff" />
          <stop offset="1" stopColor="#ff9fcf" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="9.5" fill="url(#km-logo)" />
      <ellipse cx="16" cy="16" rx="15" ry="5" fill="none" stroke="#ffd166" strokeWidth="1.6" transform="rotate(-22 16 16)" />
      <text x="16" y="19.6" textAnchor="middle" fontFamily="Outfit Variable, sans-serif" fontWeight="800" fontSize="10" fill="#0b0f33">
        KM
      </text>
    </svg>
  );
}

/** Small popover with outside-click and Escape handling. */
function Popover({ open, onClose, children, align = 'right', label }: { open: boolean; onClose: () => void; children: ReactNode; align?: 'left' | 'right'; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const el = ref.current;
      if (el && !el.parentElement?.contains(e.target as Node)) onClose();
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
      className={`glass-strong rise absolute top-[calc(100%+10px)] z-50 w-[300px] rounded-2xl p-2 ${align === 'right' ? 'right-0' : 'left-0'}`}
    >
      {children}
    </div>
  );
}

function MenuItem({ icon, children, onClick, href, download, sub, color }: { icon?: ReactNode; children: ReactNode; onClick?: () => void; href?: string; download?: boolean; sub?: string; color?: string }) {
  const cls = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#eef1ff] hover:bg-white/10 focus-visible:bg-white/10';
  const inner = (
    <>
      {color ? <span className="dot" style={{ background: color, boxShadow: `0 0 10px ${color}` }} /> : <span className="text-[#a9bbff]">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{children}</span>
        {sub && <span className="block truncate text-xs text-[#a9b3e6]">{sub}</span>}
      </span>
    </>
  );
  if (href)
    return (
      <a role="menuitem" className={cls} href={href} download={download ? profile.resumeFile : undefined} target={download ? undefined : '_blank'} rel="noreferrer" onClick={onClick}>
        {inner}
      </a>
    );
  return (
    <button role="menuitem" type="button" className={cls} onClick={onClick}>
      {inner}
    </button>
  );
}

export function LangSwitch() {
  const lang = useLang();
  const t = useT();
  return (
    <div className="segmented" role="group" aria-label={t(ui.nav.language)}>
      {(['en', 'fr'] as const).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={(e) => { setLang(l); blurOnMouse(e); }} lang={l}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function flyTo(id: PlanetId) {
  void goToPlanet(id);
}

function freeFlight() {
  const s = getState();
  if (s.phase === 'intro') void startExploration();
  else endTour();
  setState({ mapOpen: false });
}

function ExploreItems({ close }: { close: () => void }) {
  const t = useT();
  const visited = useStore((s) => s.visited);
  return (
    <>
      <MenuItem icon={<IconRocket />} onClick={() => { close(); freeFlight(); }}>
        {t(ui.nav.freeFlight)}
      </MenuItem>
      <MenuItem icon={<IconPlay />} onClick={() => { close(); startTour(0); }}>
        {t(ui.nav.guidedTour)}
      </MenuItem>
      <div className="eyebrow px-3 pb-1 pt-3">{t(ui.nav.destinations)}</div>
      {PLANETS.map((p) => (
        <MenuItem key={p.id} color={p.color} onClick={() => { close(); flyTo(p.id); }} sub={`${String(p.order).padStart(2, '0')} · ${t(p.theme)}${visited.includes(p.id) ? ' · ✓' : ''}`}>
          {t(p.name)}
        </MenuItem>
      ))}
      <div className="my-1 h-px bg-white/10" />
      <MenuItem icon={<IconBook />} onClick={() => { close(); openClassic(); }}>
        {t(ui.nav.classic)}
      </MenuItem>
    </>
  );
}

function ContactItems({ close }: { close: () => void }) {
  const t = useT();
  return (
    <>
      <MenuItem icon={<IconMail />} href={`mailto:${profile.email}`} sub={profile.email} onClick={close}>
        {t(ui.contact.send)}
      </MenuItem>
      <MenuItem icon={<IconPhone />} href={profile.phoneHref} sub={profile.phone} onClick={close}>
        {t(ui.contact.call)}
      </MenuItem>
      <MenuItem icon={<IconLinkedIn />} href={profile.linkedin} sub={profile.linkedinLabel} onClick={close}>
        LinkedIn
      </MenuItem>
      <MenuItem icon={<IconDownload />} href={asset(profile.resumeFile)} download sub={t(ui.contact.pdfNote)} onClick={close}>
        {t(ui.contact.download)}
      </MenuItem>
      <div className="my-1 h-px bg-white/10" />
      <MenuItem color="#ff7a6b" onClick={() => { close(); flyTo('contact'); }} sub={t(PLANETS[7].teaser)}>
        {t(ui.contact.flyThere)}
      </MenuItem>
    </>
  );
}

export function TopNav() {
  const t = useT();
  const mapOpen = useStore((s) => s.mapOpen);
  const phase = useStore((s) => s.phase);
  const [menu, setMenu] = useState<null | 'explore' | 'contact' | 'mobile'>(null);
  const close = () => setMenu(null);
  const toggle = (m: 'explore' | 'contact' | 'mobile') => setMenu((cur) => (cur === m ? null : m));

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-40 px-2 pt-2 md:px-4 md:pt-3">
      <nav aria-label="Main" className="glass pointer-events-auto mx-auto flex h-14 max-w-[1440px] items-center gap-2 rounded-2xl pl-2 pr-2 md:h-[60px] md:pl-3">
        <button
          type="button"
          className="flex min-w-0 items-center gap-2.5 rounded-xl px-1.5 py-1 text-left hover:bg-white/5"
          onClick={(e) => {
            blurOnMouse(e);
            if (phase === 'intro') return;
            flyTo('identity');
          }}
          aria-label={t(ui.nav.home)}
        >
          <LogoMark />
          <span className="min-w-0 leading-tight">
            <span className="block font-display text-[15px] font-semibold tracking-wide text-white">KADER MEHRI</span>
            <span className="hidden truncate text-[11px] text-[#a9b3e6] sm:block">{t(profile.title)} · {t(profile.specialties)}</span>
          </span>
        </button>

        <div className="ml-auto hidden items-center gap-1 lg:flex">
          <button type="button" className="btn btn-ghost" aria-pressed={mapOpen} onClick={(e) => { blurOnMouse(e); setState({ mapOpen: !mapOpen }); }}>
            <IconMap /> {t(ui.nav.map)}
          </button>
          <div className="relative">
            <button type="button" className="btn btn-ghost" aria-haspopup="menu" aria-expanded={menu === 'explore'} onClick={() => toggle('explore')}>
              <IconCompass /> {t(ui.nav.explore)} <IconChevronDown size={14} />
            </button>
            <Popover open={menu === 'explore'} onClose={close} label={t(ui.nav.explore)}>
              <ExploreItems close={close} />
            </Popover>
          </div>
          <a className="btn btn-ghost" href={asset(profile.resumeFile)} download={profile.resumeFile} title={t(ui.nav.download)}>
            <IconDownload /> {t(ui.nav.downloadShort)}
          </a>
          <div className="relative">
            <button type="button" className="btn btn-ghost" aria-haspopup="menu" aria-expanded={menu === 'contact'} onClick={() => toggle('contact')}>
              <IconMail /> {t(ui.nav.contact)} <IconChevronDown size={14} />
            </button>
            <Popover open={menu === 'contact'} onClose={close} label={t(ui.nav.contact)}>
              <ContactItems close={close} />
            </Popover>
          </div>
          <div className="ml-1">
            <LangSwitch />
          </div>
        </div>

        <div className="relative ml-auto flex items-center gap-1.5 lg:hidden">
          <a className="btn btn-soft btn-icon" href={asset(profile.resumeFile)} download={profile.resumeFile} aria-label={t(ui.nav.download)}>
            <IconDownload />
          </a>
          <button type="button" className="btn btn-soft btn-icon" aria-label={t(ui.nav.map)} onClick={() => setState({ mapOpen: !mapOpen })}>
            <IconMap />
          </button>
          <button type="button" className="btn btn-soft btn-icon" aria-haspopup="menu" aria-expanded={menu === 'mobile'} aria-label={t(ui.nav.menu)} onClick={() => toggle('mobile')}>
            {menu === 'mobile' ? <IconClose /> : <IconMenu />}
          </button>
          <Popover open={menu === 'mobile'} onClose={close} label={t(ui.nav.menu)}>
            <div className="max-h-[70vh] overflow-y-auto scroll-soft">
              <div className="flex items-center justify-between px-3 py-2">
                <span className="eyebrow">{t(ui.nav.language)}</span>
                <LangSwitch />
              </div>
              <div className="my-1 h-px bg-white/10" />
              <ExploreItems close={close} />
              <div className="my-1 h-px bg-white/10" />
              <div className="eyebrow px-3 pb-1 pt-2">{t(ui.nav.contact)}</div>
              <ContactItems close={close} />
            </div>
          </Popover>
        </div>
      </nav>
    </header>
  );
}
