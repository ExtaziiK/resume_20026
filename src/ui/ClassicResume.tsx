import { useEffect, useRef } from 'react';
import { asset, education, experiences, interests, profile, skillGroups, spokenLanguages } from '../data/resume';
import { ui } from '../data/ui';
import { closeClassic, useStore } from '../state/store';
import { Bullets } from './content';
import { useT } from './hooks';
import { IconArrowLeft, IconDownload, IconLinkedIn, IconMail, IconPhone, IconPin } from './icons';
import { LangSwitch, LogoMark } from './TopNav';

/** Skill groups that also anchor the matching planets ("Read" buttons). */
const GROUP_ANCHOR: Record<string, string> = { ai: 'cv-ai', cloud: 'cv-cloud', devops: 'cv-devops', db: 'cv-engineering' };

function H2({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="scroll-mt-24 font-display text-2xl font-bold text-white print:text-black">
      <span className="gradient-text print:text-black">{children}</span>
    </h2>
  );
}

/**
 * The conventional resume: every fact from the PDF, readable without flying anywhere.
 * Also the fallback when WebGL is unavailable.
 */
export function ClassicResume({ fallback }: { fallback?: 'nowebgl' | 'crashed' }) {
  const t = useT();
  const section = useStore((s) => s.classic.section);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    const target = section ? document.getElementById(section.startsWith('cv-') ? section : `cv-${section}`) : null;
    if (target) target.scrollIntoView({ block: 'start' });
    else el.scrollTo({ top: 0 });
  }, [section]);

  const toc = [
    ['cv-profile', t(ui.classic.profile)],
    ['cv-experience', t(ui.classic.experience)],
    ['cv-skills', t(ui.classic.skills)],
    ['cv-education', t(ui.classic.education)],
    ['cv-languages', t(ui.classic.languages)],
    ['cv-contact', t(ui.classic.contact)],
  ] as const;
  const newestFirst = [...experiences].reverse();

  return (
    <div
      ref={root}
      tabIndex={-1}
      className="scroll-soft fixed inset-0 z-[60] overflow-y-auto outline-none print:static print:overflow-visible"
      style={{ background: 'radial-gradient(120% 80% at 50% 0%, #1d2370 0%, #0d1240 55%, #080b2b 100%)' }}
      aria-labelledby="cv-title"
      role={fallback ? 'main' : 'dialog'}
      aria-modal={fallback ? undefined : true}
    >
      <div className="no-print sticky top-0 z-10 border-b border-white/10 bg-[#0d1240]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <LogoMark />
          <span className="hidden font-display font-semibold tracking-wide text-white sm:inline">KADER MEHRI</span>
          <div className="ml-auto flex items-center gap-2">
            <LangSwitch />
            <a className="btn btn-soft btn-sm" href={asset(profile.resumeFile)} download={profile.resumeFile}>
              <IconDownload size={14} /> <span className="hidden sm:inline">{t(ui.nav.download)}</span>
            </a>
            {!fallback && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => closeClassic()}>
                <IconArrowLeft size={14} /> {t(ui.classic.back)}
              </button>
            )}
          </div>
        </div>
      </div>

      <article className="mx-auto max-w-5xl px-5 pb-20 pt-8 md:pt-12 print:text-black">
        {fallback && (
          <div className="mb-8 rounded-2xl border border-[#ffd166]/40 bg-[#ffd166]/10 px-4 py-3 text-sm text-[#ffe3a3]" role="note">
            {t(fallback === 'nowebgl' ? ui.classic.fallback : ui.classic.crashed)}
            {fallback === 'crashed' && (
              <button type="button" className="btn btn-soft btn-sm ml-3" onClick={() => window.location.reload()}>
                {t(ui.classic.retry)}
              </button>
            )}
          </div>
        )}

        <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <img
            src={asset(profile.photo)}
            alt={profile.name}
            width={132}
            height={132}
            className="h-[132px] w-[132px] shrink-0 rounded-3xl bg-gradient-to-br from-[#3d8bff]/40 to-[#ff6fb5]/30 object-cover ring-2 ring-white/15"
          />
          <div className="min-w-0">
            <h1 id="cv-title" className="font-display text-4xl font-extrabold tracking-tight text-white md:text-5xl print:text-black">
              {profile.name.toUpperCase()}
            </h1>
            <p className="mt-1 text-xl font-semibold text-[#a9e9ff] print:text-black">{t(profile.title)}</p>
            <p className="font-mono text-sm text-[#c9d2ff] print:text-black">{t(profile.specialties)}</p>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-[#d5dbff] print:text-black">
              <li className="inline-flex items-center gap-1.5">
                <IconPin size={14} /> {t(profile.location)}
              </li>
              <li>
                <a className="inline-flex items-center gap-1.5 hover:underline" href={`mailto:${profile.email}`}>
                  <IconMail size={14} /> {profile.email}
                </a>
              </li>
              <li>
                <a className="inline-flex items-center gap-1.5 hover:underline" href={profile.phoneHref}>
                  <IconPhone size={14} /> {profile.phone}
                </a>
              </li>
              <li>
                <a className="inline-flex items-center gap-1.5 hover:underline" href={profile.linkedin} target="_blank" rel="noreferrer">
                  <IconLinkedIn size={14} /> {profile.linkedinLabel}
                </a>
              </li>
            </ul>
          </div>
        </header>

        <nav aria-label={t(ui.classic.onThisPage)} className="no-print mt-8 flex flex-wrap gap-2">
          {toc.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="chip hover:bg-white/15" onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
              {label}
            </a>
          ))}
        </nav>

        <div className="mt-10 grid gap-12">
          <section aria-labelledby="cv-profile">
            <H2 id="cv-profile">{t(ui.classic.profile)}</H2>
            <p className="mt-2 font-display text-lg text-white print:text-black">“{t(profile.tagline)}”</p>
            <p className="mt-3 max-w-3xl leading-relaxed text-[#d5dbff] print:text-black">{t(profile.summary)}</p>
          </section>

          <section aria-labelledby="cv-experience">
            <H2 id="cv-experience">{t(ui.classic.experience)}</H2>
            <ol className="mt-5 space-y-5">
              {newestFirst.map((e) => (
                <li key={e.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 print:border-black/20 print:bg-transparent">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-white print:text-black">
                      {t(e.title)}
                      {e.current && <span className="chip ml-2 align-middle !text-[11px] text-[#ffe3a3]">{t(ui.panel.current)}</span>}
                    </h3>
                    <p className="font-mono text-sm text-[#a9b3e6] print:text-black">{t(e.period)}</p>
                  </div>
                  <p className="mb-3 text-sm font-medium text-[#c9d2ff] print:text-black">{e.company}</p>
                  <Bullets items={e.bullets} accent={e.current ? '#ffd166' : '#84f7ff'} />
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="cv-skills">
            <H2 id="cv-skills">{t(ui.classic.skills)}</H2>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              {skillGroups.map((g) => (
                <div key={g.id} id={GROUP_ANCHOR[g.id]} className="scroll-mt-24 rounded-2xl border border-white/10 bg-white/[0.04] p-4 print:border-black/20">
                  <dt className="eyebrow mb-2 print:text-black">{t(g.label)}</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {g.items.map((it, i) => (
                      <span key={i} className="chip print:text-black">
                        {t(it)}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="cv-education">
            <H2 id="cv-education">{t(ui.classic.education)}</H2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-3">
              {[...education.degrees, ...education.certifications].map((d) => (
                <li key={d.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 print:border-black/20">
                  <p className="eyebrow mb-1 print:text-black">{t(d.kind)}</p>
                  <p className="font-semibold text-white print:text-black">{t(d.title)}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid gap-12 sm:grid-cols-2">
            <section aria-labelledby="cv-languages">
              <H2 id="cv-languages">{t(ui.classic.languages)}</H2>
              <ul className="mt-4 space-y-2">
                {spokenLanguages.map((l) => (
                  <li key={l.name.en} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 print:border-black/20">
                    <span className="font-semibold text-white print:text-black">{t(l.name)}</span>
                    <span className="text-sm text-[#c9d2ff] print:text-black">{t(l.level)}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="cv-interests">
              <H2 id="cv-interests">{t(ui.classic.interests)}</H2>
              <ul className="mt-4 space-y-2">
                {interests.map((it, i) => (
                  <li key={i} className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white print:border-black/20 print:text-black">
                    {t(it)}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section aria-labelledby="cv-contact" className="rounded-3xl border border-white/10 bg-white/[0.05] p-6 print:border-black/20">
            <H2 id="cv-contact">{t(ui.classic.contact)}</H2>
            <p className="mt-2 text-[#d5dbff] print:text-black">{t(ui.contact.intro)}</p>
            <div className="no-print mt-5 flex flex-wrap gap-2">
              <a className="btn btn-warm" href={`mailto:${profile.email}`}>
                <IconMail size={16} /> {t(ui.contact.send)}
              </a>
              <a className="btn btn-soft" href={profile.linkedin} target="_blank" rel="noreferrer">
                <IconLinkedIn size={16} /> LinkedIn
              </a>
              <a className="btn btn-soft" href={profile.phoneHref}>
                <IconPhone size={16} /> {profile.phone}
              </a>
              <a className="btn btn-primary" href={asset(profile.resumeFile)} download={profile.resumeFile}>
                <IconDownload size={16} /> {t(ui.contact.download)}
              </a>
            </div>
            <p className="no-print mt-2 text-xs text-[#9aa6dd]">{t(ui.contact.pdfNote)}</p>
          </section>
        </div>
      </article>
    </div>
  );
}
