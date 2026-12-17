import { useEffect, useRef, useState, type ReactNode } from 'react';
import { asset, profile } from '../data/resume';
import { ui } from '../data/ui';
import { openClassic, setLang, setState, useStore } from '../state/store';
import { goToPlanet, setNavMode } from '../systems/director';
import { blurOnMouse, useLang, useT } from './hooks';
import { IconBook, IconChevronDown, IconClose, IconDownload, IconLinkedIn, IconMail, IconMap, IconMenu, IconPhone, IconPin, IconPlay } from './icons';

/** Monogram: a thin ring with the initials. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="15" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
      <text x="16" y="20.2" textAnchor="middle" fontFamily="Inter Variable, sans-serif" fontWeight="650" fontSize="11.5" letterSpacing="0.5" fill="#f2f4f7">
        KM
      </text>
    </svg>
  );
}

/** Small popover with outside-click and Escape handling. */
function Popover({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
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
      className="glass-strong rise absolute right-0 top-[calc(100%+8px)] z-50 w-[288px] rounded-xl p-1.5"
    >
      {children}
    </div>
  );
}

function MenuItem({ icon, children, onClick, href, download, sub }: { icon: ReactNode; children: ReactNode; onClick?: () => void; href?: string; download?: boolean; sub?: string }) {
  const cls = 'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-[#e8ebf0] hover:bg-white/[0.07] focus-visible:bg-white/[0.07]';
  const inner = (
    <>
      <span className="text-[#808897]">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{children}</span>
        {sub && <span className="block truncate text-xs text-[#808897]">{sub}</span>}
      </span>
    </>
  );
  if (href)
    return (
      <a role="menuitem" className={cls} href={href} download={download ? profile.resumeFile : undefined} target={download || href.startsWith('mailto:') || href.startsWith('tel:') ? undefined : '_blank'} rel="noreferrer" onClick={onClick}>
        {inner}
      </a>
    );
  return (
    <button role="menuitem" type="button" className={cls} onClick={onClick}>
      {inner}
    </button>
  );
}

const Divider = () => <div className="mx-2 my-1 h-px bg-white/[0.07]" />;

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

function ContactItems({ close }: { close: () => void }) {
  const t = useT();
  return (
    <>
      <MenuItem icon={<IconMail size={16} />} href={`mailto:${profile.email}`} sub={profile.email} onClick={close}>
        {t(ui.contact.send)}
      </MenuItem>
      <MenuItem icon={<IconPhone size={16} />} href={profile.phoneHref} sub={profile.phone} onClick={close}>
        {t(ui.contact.call)}
      </MenuItem>
      <MenuItem icon={<IconLinkedIn size={16} />} href={profile.linkedin} sub={profile.linkedinLabel} onClick={close}>
        LinkedIn
      </MenuItem>
      <Divider />
      <MenuItem icon={<IconPin size={16} />} onClick={() => { close(); void goToPlanet('contact'); }}>
        {t(ui.nav.flyToContact)}
      </MenuItem>
    </>
  );
}

export function TopNav() {
  const t = useT();
  const mapOpen = useStore((s) => s.mapOpen);
  const phase = useStore((s) => s.phase);
  const guided = useStore((s) => s.mode === 'guided');
  const [menu, setMenu] = useState<null | 'contact' | 'mobile'>(null);
  const close = () => setMenu(null);
  const toggle = (m: 'contact' | 'mobile') => setMenu((cur) => (cur === m ? null : m));
  const toggleMap = () => setState({ mapOpen: !mapOpen });
  const toggleTour = () => setNavMode(guided ? 'manual' : 'guided');

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 md:px-4 md:pt-4">
      <nav aria-label="Main" className="glass pointer-events-auto mx-auto flex h-12 max-w-[1440px] items-center gap-1 rounded-xl pl-2 pr-1.5 md:h-[52px] md:pl-3 md:pr-2">
        <button
          type="button"
          className="flex min-w-0 items-center gap-2.5 rounded-lg px-1 py-1 text-left hover:bg-white/[0.04]"
          onClick={(e) => {
            blurOnMouse(e);
            if (phase !== 'intro') void goToPlanet('identity');
          }}
          aria-label={t(ui.nav.home)}
        >
          <LogoMark />
          <span className="min-w-0 truncate text-[15px] font-semibold tracking-[-0.01em] text-white">{profile.name}</span>
          <span className="hidden truncate text-[13px] text-[#808897] xl:inline">{t(profile.title)}</span>
        </button>

        <div className="ml-auto hidden items-center gap-0.5 lg:flex">
          <button type="button" className="btn btn-ghost btn-sm" aria-pressed={mapOpen} onClick={(e) => { blurOnMouse(e); toggleMap(); }}>
            <IconMap size={16} /> {t(ui.nav.map)}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" aria-pressed={guided} onClick={(e) => { blurOnMouse(e); toggleTour(); }}>
            <IconPlay size={15} /> {t(ui.nav.tour)}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => { blurOnMouse(e); openClassic(); }}>
            <IconBook size={16} /> {t(ui.nav.resume)}
          </button>
          <div className="relative">
            <button type="button" className="btn btn-ghost btn-sm" aria-haspopup="menu" aria-expanded={menu === 'contact'} onClick={() => toggle('contact')}>
              <IconMail size={16} /> {t(ui.nav.contact)} <IconChevronDown size={13} />
            </button>
            <Popover open={menu === 'contact'} onClose={close} label={t(ui.nav.contact)}>
              <ContactItems close={close} />
            </Popover>
          </div>
          <a className="btn btn-primary btn-sm ml-2" href={asset(profile.resumeFile)} download={profile.resumeFile} title={t(ui.nav.downloadPdf)}>
            <IconDownload size={15} /> {t(ui.nav.download)}
          </a>
          <div className="ml-2">
            <LangSwitch />
          </div>
        </div>

        <div className="relative ml-auto flex items-center gap-1 lg:hidden">
          <a className="btn btn-primary btn-sm" href={asset(profile.resumeFile)} download={profile.resumeFile} aria-label={t(ui.nav.downloadPdf)}>
            <IconDownload size={15} /> {t(ui.nav.pdf)}
          </a>
          <button type="button" className="btn btn-ghost btn-icon" aria-haspopup="menu" aria-expanded={menu === 'mobile'} aria-label={t(ui.nav.menu)} onClick={() => toggle('mobile')}>
            {menu === 'mobile' ? <IconClose size={18} /> : <IconMenu size={18} />}
          </button>
          <Popover open={menu === 'mobile'} onClose={close} label={t(ui.nav.menu)}>
            <div className="scroll-soft max-h-[72vh] overflow-y-auto">
              <MenuItem icon={<IconMap size={16} />} onClick={() => { close(); toggleMap(); }}>
                {t(ui.nav.map)}
              </MenuItem>
              <MenuItem icon={<IconPlay size={16} />} onClick={() => { close(); toggleTour(); }}>
                {guided ? t(ui.tour.end) : t(ui.nav.tour)}
              </MenuItem>
              <MenuItem icon={<IconBook size={16} />} onClick={() => { close(); openClassic(); }}>
                {t(ui.nav.resume)}
              </MenuItem>
              <Divider />
              <ContactItems close={close} />
              <Divider />
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-sm text-[#b4bbc7]">{t(ui.nav.language)}</span>
                <LangSwitch />
              </div>
            </div>
          </Popover>
        </div>
      </nav>
    </header>
  );
}
