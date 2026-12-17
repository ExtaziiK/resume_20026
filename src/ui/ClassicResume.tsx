import { useEffect, useRef, type ReactNode } from 'react';
import { asset, education, experiences, interests, profile, skillGroups, spokenLanguages } from '../data/resume';
import { ui } from '../data/ui';
import { closeClassic, useStore } from '../state/store';
import { Bullets, CurrentBadge } from './content';
import { useT } from './hooks';
import { IconArrowLeft, IconDownload, IconLinkedIn, IconMail, IconPhone, IconPin } from './icons';
import { LangSwitch, LogoMark } from './TopNav';

/** Skill groups that also anchor the matching planets ("Read" buttons). */
const GROUP_ANCHOR: Record<string, string> = { ai: 'cv-ai', cloud: 'cv-cloud', devops: 'cv-devops', db: 'cv-engineering' };

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="scroll-mt-24 border-b border-white/10 pb-2.5 text-[13px] font-semibold uppercase tracking-[0.08em] text-[#9aa2b0] print:border-black/30 print:text-black">
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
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
  const link = 'inline-flex items-center gap-1.5 underline-offset-4 hover:text-white hover:underline';

  return (
    <div
      ref={root}
      tabIndex={-1}
      className="scroll-soft fixed inset-0 z-[60] overflow-y-auto bg-[#07080c] outline-none print:static print:overflow-visible print:bg-white"
      aria-labelledby="cv-title"
      role={fallback ? 'main' : 'dialog'}
      aria-modal={fallback ? undefined : true}
    >
      <div className="no-print sticky top-0 z-10 border-b border-white/[0.07] bg-[#07080c]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-2.5">
          <LogoMark />
          <span className="hidden text-[15px] font-semibold text-white sm:inline">{profile.name}</span>
          <div className="ml-auto flex items-center gap-2">
            <LangSwitch />
            <a className="btn btn-soft btn-sm" href={asset(profile.resumeFile)} download={profile.resumeFile} aria-label={t(ui.nav.downloadPdf)}>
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

      <article className="mx-auto max-w-3xl px-5 pb-24 pt-10 md:pt-14 print:text-black [&_.prose-panel]:text-[15px]">
        {fallback && (
          <div className="mb-10 flex flex-wrap items-center gap-3 rounded-xl border border-white/15 px-4 py-3 text-sm text-[#c3c9d3]" role="note">
            <span className="min-w-0 flex-1">{t(fallback === 'nowebgl' ? ui.classic.fallback : ui.classic.crashed)}</span>
            {fallback === 'crashed' && (
              <button type="button" className="btn btn-soft btn-sm" onClick={() => window.location.reload()}>
                {t(ui.classic.retry)}
              </button>
            )}
          </div>
        )}

        <header className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <img
            src={asset(profile.photo)}
            alt={profile.name}
            width={104}
            height={104}
            className="h-[104px] w-[104px] shrink-0 rounded-2xl bg-white/5 object-cover ring-1 ring-white/15"
          />
          <div className="min-w-0">
            <h1 id="cv-title" className="text-[2.5rem] font-semibold leading-none tracking-[-0.02em] text-white print:text-black">
              {profile.name}
            </h1>
            <p className="mt-2.5 text-lg font-medium text-[#e8ebf0] print:text-black">{t(profile.title)}</p>
            <p className="mt-0.5 text-[15px] text-[#9aa2b0] print:text-black">{t(profile.specialties)}</p>
          </div>
        </header>

        <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-[#b4bbc7] print:text-black">
          <li className="inline-flex items-center gap-1.5">
            <IconPin size={14} /> {t(profile.location)}
          </li>
          <li>
            <a className={link} href={`mailto:${profile.email}`}>
              <IconMail size={14} /> {profile.email}
            </a>
          </li>
          <li>
            <a className={link} href={profile.phoneHref}>
              <IconPhone size={14} /> {profile.phone}
            </a>
          </li>
          <li>
            <a className={link} href={profile.linkedin} target="_blank" rel="noreferrer">
              <IconLinkedIn size={14} /> LinkedIn
            </a>
          </li>
        </ul>

        <nav aria-label={t(ui.classic.onThisPage)} className="no-print mt-8 flex flex-wrap gap-1.5">
          {toc.map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="chip hover:border-white/25 hover:text-white"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="mt-12 grid gap-14">
          <Block id="cv-profile" title={t(ui.classic.profile)}>
            <p className="text-[17px] font-medium leading-relaxed text-white print:text-black">{t(profile.tagline)}</p>
            <p className="prose-panel mt-3 print:text-black">{t(profile.summary)}</p>
          </Block>

          <Block id="cv-experience" title={t(ui.classic.experience)}>
            <ol className="space-y-10">
              {newestFirst.map((e) => (
                <li key={e.id}>
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0">
                      <h3 className="text-[17px] font-semibold leading-snug text-white print:text-black">{t(e.title)}</h3>
                      <p className="mt-0.5 text-[14px] text-[#9aa2b0] print:text-black">{e.company}</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      {e.current && <CurrentBadge />}
                      <p className="text-[14px] tabular-nums text-[#9aa2b0] print:text-black">{t(e.period)}</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <Bullets items={e.bullets} />
                  </div>
                </li>
              ))}
            </ol>
          </Block>

          <Block id="cv-skills" title={t(ui.classic.skills)}>
            <dl className="divide-y divide-white/[0.06] print:divide-black/10">
              {skillGroups.map((g) => (
                <div key={g.id} id={GROUP_ANCHOR[g.id]} className="grid scroll-mt-24 gap-1 py-3 first:pt-0 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="text-[14px] text-[#9aa2b0] print:text-black">{t(g.label)}</dt>
                  <dd className="text-[15px] text-white print:text-black">{g.items.map((it) => t(it)).join(' · ')}</dd>
                </div>
              ))}
            </dl>
          </Block>

          <Block id="cv-education" title={t(ui.classic.education)}>
            <ul className="space-y-3">
              {[...education.degrees, ...education.certifications].map((d) => (
                <li key={d.id} className="text-[15px] font-medium text-white print:text-black">
                  {t(d.title)}
                </li>
              ))}
            </ul>
          </Block>

          <div className="grid gap-14 sm:grid-cols-2 sm:gap-10">
            <Block id="cv-languages" title={t(ui.classic.languages)}>
              <dl className="space-y-2">
                {spokenLanguages.map((l) => (
                  <div key={l.name.en} className="flex items-baseline justify-between gap-4 text-[15px]">
                    <dt className="font-medium text-white print:text-black">{t(l.name)}</dt>
                    <dd className="text-[#9aa2b0] print:text-black">{t(l.level)}</dd>
                  </div>
                ))}
              </dl>
            </Block>
            <Block id="cv-interests" title={t(ui.classic.interests)}>
              <ul className="space-y-2">
                {interests.map((it, i) => (
                  <li key={i} className="text-[15px] text-white print:text-black">
                    {t(it)}
                  </li>
                ))}
              </ul>
            </Block>
          </div>

          <Block id="cv-contact" title={t(ui.classic.contact)}>
            <div className="no-print flex flex-wrap gap-2">
              <a className="btn btn-primary" href={`mailto:${profile.email}`}>
                <IconMail size={16} /> {t(ui.contact.send)}
              </a>
              <a className="btn btn-soft" href={profile.linkedin} target="_blank" rel="noreferrer">
                <IconLinkedIn size={16} /> LinkedIn
              </a>
              <a className="btn btn-soft" href={profile.phoneHref}>
                <IconPhone size={16} /> {profile.phone}
              </a>
              <a className="btn btn-soft" href={asset(profile.resumeFile)} download={profile.resumeFile}>
                <IconDownload size={16} /> {t(ui.contact.download)}
              </a>
            </div>
            <p className="no-print mt-2.5 text-xs text-[#808897]">{t(ui.contact.pdfNote)}</p>
          </Block>
        </div>
      </article>
    </div>
  );
}
