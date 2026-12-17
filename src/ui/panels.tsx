import { useState, type ReactNode } from 'react';
import {
  asset,
  currentRole,
  education,
  experiences,
  interests,
  leadRole,
  profile,
  seniorCloudRole,
  skillGroups,
  spokenLanguages,
  supportRole,
} from '../data/resume';
import type { PlanetId } from '../data/types';
import { ui } from '../data/ui';
import { setState, showToast, useStore } from '../state/store';
import { goToPlanet } from '../systems/director';
import { Bullets, ChipGroup, Chips, RoleCard, RoleMeta, Section, Source } from './content';
import { useT } from './hooks';
import { IconCheck, IconChevronDown, IconCopy, IconDownload, IconLinkedIn, IconMail, IconPhone, IconPin } from './icons';

const group = (id: string) => skillGroups.find((g) => g.id === id)!;

function Groups({ ids }: { ids: string[] }) {
  const t = useT();
  return (
    <div className="space-y-3.5">
      {ids.map((id) => {
        const g = group(id);
        return <ChipGroup key={id} label={t(g.label)} items={g.items} />;
      })}
    </div>
  );
}

function Certification() {
  const t = useT();
  return (
    <p className="flex items-center gap-2.5 text-[15px] font-medium text-white">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-white/20 text-[#e8ebf0]">
        <IconCheck size={13} strokeWidth={2.4} />
      </span>
      {t(education.certifications[0].title)}
    </p>
  );
}

// ---------------------------------------------------------------------------

function IdentityContent() {
  const t = useT();
  return (
    <>
      <div className="flex items-center gap-4">
        <img
          src={asset(profile.photo)}
          alt={profile.name}
          width={80}
          height={80}
          className="h-20 w-20 shrink-0 rounded-xl bg-white/5 object-cover ring-1 ring-white/15"
        />
        <div className="min-w-0">
          <p className="text-xl font-semibold leading-tight text-white">{profile.name}</p>
          <p className="mt-1 text-[14px] text-[#c3c9d3]">{t(profile.title)}</p>
          <p className="mt-0.5 text-[13px] text-[#9aa2b0]">{t(profile.specialties)}</p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-[#9aa2b0]">
            <IconPin size={13} /> {t(profile.location)}
          </p>
        </div>
      </div>
      <p className="mt-6 text-[16px] font-medium leading-relaxed text-white">{t(profile.tagline)}</p>
      <Section title={t(ui.sections.profile)}>
        <p className="prose-panel">{t(profile.summary)}</p>
      </Section>
      <div className="mt-7 flex flex-wrap gap-2">
        <a className="btn btn-primary" href={asset(profile.resumeFile)} download={profile.resumeFile}>
          <IconDownload size={16} /> {t(ui.contact.download)}
        </a>
        <button type="button" className="btn btn-soft" onClick={() => void goToPlanet('contact')}>
          <IconMail size={16} /> {t(ui.nav.contact)}
        </button>
      </div>
    </>
  );
}

function AIContent() {
  const t = useT();
  return (
    <>
      <Section title={t(ui.sections.role)}>
        <RoleCard exp={currentRole} />
      </Section>
      <Section title={t(ui.sections.skills)}>
        <Groups ids={['ai', 'microsoft']} />
      </Section>
    </>
  );
}

function CloudContent() {
  const t = useT();
  return (
    <>
      <Section title={t(ui.sections.highlights)}>
        <Source exp={seniorCloudRole} />
        <Bullets items={seniorCloudRole.bullets.slice(0, 2)} />
      </Section>
      <Section title={t(ui.sections.skills)}>
        <Chips items={group('cloud').items} />
      </Section>
      <Section title={t(ui.sections.certification)}>
        <Certification />
      </Section>
    </>
  );
}

function DevOpsContent() {
  const t = useT();
  return (
    <>
      <Section title={t(ui.sections.highlights)}>
        <Source exp={seniorCloudRole} />
        <Bullets items={seniorCloudRole.bullets.slice(2, 5)} />
      </Section>
      <Section title={t(ui.sections.skills)}>
        <Groups ids={['devops', 'os', 'languages']} />
      </Section>
    </>
  );
}

function EngineeringContent() {
  const t = useT();
  return (
    <>
      <Section title={t(ui.sections.troubleshooting)}>
        <Source exp={supportRole} />
        <Bullets items={[supportRole.bullets[0]]} />
      </Section>
      <Section title={t(ui.sections.incidents)}>
        <Source exp={leadRole} />
        <Bullets items={[leadRole.bullets[0], leadRole.bullets[1], leadRole.bullets[3]]} />
      </Section>
      <Section title={t(ui.sections.monitoring)}>
        <Source exp={seniorCloudRole} />
        <Bullets items={[seniorCloudRole.bullets[5]]} />
      </Section>
      <Section title={t(ui.sections.skills)}>
        <Groups ids={['db', 'web', 'monitoring', 'ticketing']} />
      </Section>
    </>
  );
}

/** Newest first, one role open at a time; kept in step with the 3D timeline. */
function CareerContent() {
  const t = useT();
  const step = useStore((s) => s.careerStep);
  const order = experiences.map((_, i) => i).reverse();
  return (
    <ol className="divide-y divide-white/[0.07] border-y border-white/[0.07]" aria-label={t(ui.sections.timeline)}>
      {order.map((i) => {
        const e = experiences[i];
        const open = i === step;
        return (
          <li key={e.id}>
            <button
              type="button"
              className="group flex w-full items-start gap-4 py-3.5 text-left"
              aria-expanded={open}
              onClick={() => setState({ careerStep: i })}
            >
              <span className="w-10 shrink-0 pt-px text-[13px] font-semibold tabular-nums text-[#808897]">{e.year}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium leading-snug text-white group-hover:underline group-hover:underline-offset-4">{t(e.title)}</span>
                <span className="mt-1 block">
                  <RoleMeta exp={e} />
                </span>
              </span>
              <IconChevronDown size={16} className={`mt-0.5 shrink-0 text-[#808897] transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
              <div className="rise pb-5 pl-14">
                <Bullets items={e.bullets} />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function EducationContent() {
  const t = useT();
  return (
    <>
      <Section title={t(ui.sections.degrees)}>
        <ul className="space-y-2.5">
          {education.degrees.map((d) => (
            <li key={d.id} className="text-[15px] font-medium leading-snug text-white">
              {t(d.title)}
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t(ui.sections.certification)}>
        <Certification />
      </Section>
      <Section title={t(ui.sections.languages)}>
        <dl className="space-y-1.5">
          {spokenLanguages.map((l) => (
            <div key={l.name.en} className="flex items-baseline justify-between gap-4 text-[14px]">
              <dt className="font-medium text-white">{t(l.name)}</dt>
              <dd className="text-[#9aa2b0]">{t(l.level)}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title={t(ui.sections.interests)}>
        <p className="prose-panel">{interests.map((i) => t(i)).join(' · ')}</p>
      </Section>
    </>
  );
}

function ContactRow({ icon, label, children, action }: { icon: ReactNode; label: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="shrink-0 text-[#808897]">{icon}</span>
      <div className="min-w-0 flex-1">
        <dt className="text-[12px] text-[#808897]">{label}</dt>
        <dd className="truncate text-[14px] font-medium text-white">{children}</dd>
      </div>
      {action}
    </div>
  );
}

function ContactContent() {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      showToast(t(ui.toast.emailCopied));
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };
  const link = 'underline-offset-4 hover:underline';
  return (
    <>
      <dl className="divide-y divide-white/[0.07] rounded-xl border border-white/10">
        <ContactRow
          icon={<IconMail size={17} />}
          label={t(ui.contact.email)}
          action={
            <button
              type="button"
              className="btn btn-ghost btn-sm -mr-1.5 shrink-0"
              onClick={() => void copy()}
              aria-label={`${t(ui.contact.copy)} · ${profile.email}`}
              title={t(ui.contact.copy)}
            >
              {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
              <span className="hidden sm:inline">{copied ? t(ui.contact.copied) : t(ui.contact.copy)}</span>
            </button>
          }
        >
          <a className={link} href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
        </ContactRow>
        <ContactRow icon={<IconPhone size={17} />} label={t(ui.contact.phone)}>
          <a className={link} href={profile.phoneHref}>
            {profile.phone}
          </a>
        </ContactRow>
        <ContactRow icon={<IconLinkedIn size={17} />} label={t(ui.contact.linkedin)}>
          <a className={link} href={profile.linkedin} target="_blank" rel="noreferrer">
            {profile.linkedinLabel.replace(/^linkedin\.com\//, '')}
          </a>
        </ContactRow>
        <ContactRow icon={<IconPin size={17} />} label={t(ui.contact.location)}>
          {t(profile.location)}
        </ContactRow>
      </dl>
      <div className="mt-5 grid gap-2">
        <a className="btn btn-primary btn-lg" href={`mailto:${profile.email}`}>
          <IconMail size={17} /> {t(ui.contact.send)}
        </a>
        <div className="grid grid-cols-2 gap-2">
          <a className="btn btn-soft" href={profile.linkedin} target="_blank" rel="noreferrer">
            <IconLinkedIn size={16} /> LinkedIn
          </a>
          <a className="btn btn-soft" href={asset(profile.resumeFile)} download={profile.resumeFile}>
            <IconDownload size={16} /> {t(ui.nav.download)}
          </a>
        </div>
      </div>
      <p className="mt-2.5 text-center text-xs text-[#808897]">{t(ui.contact.pdfNote)}</p>
    </>
  );
}

const CONTENT: Record<PlanetId, () => ReactNode> = {
  identity: IdentityContent,
  ai: AIContent,
  cloud: CloudContent,
  devops: DevOpsContent,
  engineering: EngineeringContent,
  career: CareerContent,
  education: EducationContent,
  contact: ContactContent,
};

export function PlanetContent({ id }: { id: PlanetId }) {
  const C = CONTENT[id];
  return <C />;
}
