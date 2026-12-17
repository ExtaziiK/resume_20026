import { useState, type ReactNode } from 'react';
import { CAREER_KEYS } from '../data/anchors';
import { PLANET_BY_ID } from '../data/planets';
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
import type { L10n, PlanetId } from '../data/types';
import { ui } from '../data/ui';
import { setState, showToast, useStore } from '../state/store';
import { goToPlanet } from '../systems/director';
import { Bullets, Chips, RoleCard, Section } from './content';
import { useT } from './hooks';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBriefcase,
  IconCheck,
  IconCopy,
  IconDownload,
  IconGlobe,
  IconLinkedIn,
  IconMail,
  IconPhone,
  IconPin,
  IconSparkle,
} from './icons';

const group = (id: string) => skillGroups.find((g) => g.id === id)!.items;
const same = (s: string): L10n => ({ en: s, fr: s });

function Lead({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-relaxed text-[#d8ddff]">{children}</p>;
}

function Fact({ icon, children, color }: { icon: ReactNode; children: ReactNode; color: string }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-[#e3e7ff]">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `${color}22`, color }}>
        {icon}
      </span>
      {children}
    </li>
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
          width={88}
          height={88}
          className="h-[88px] w-[88px] shrink-0 rounded-2xl bg-gradient-to-br from-[#3d8bff]/40 to-[#2de2e6]/30 object-cover ring-2 ring-white/20"
        />
        <div className="min-w-0">
          <p className="font-display text-2xl font-bold leading-tight text-white">{profile.name}</p>
          <p className="text-[15px] font-medium text-[#a9e9ff]">{t(profile.title)}</p>
          <p className="mt-0.5 text-sm text-[#c9d2ff]">{t(profile.specialties)}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-sm text-[#c9d2ff]">
            <IconPin size={14} /> {t(profile.location)}
          </p>
        </div>
      </div>
      <blockquote className="mt-5 rounded-2xl border-l-2 border-[#2de2e6] bg-white/[0.04] px-4 py-3 font-display text-lg leading-snug text-white">
        “{t(profile.tagline)}”
      </blockquote>
      <Section title={t(ui.identity.profile)}>
        <Lead>{t(profile.summary)}</Lead>
      </Section>
      <Section title={t(ui.identity.facts)}>
        <ul className="grid gap-2 sm:grid-cols-2">
          <Fact icon={<IconSparkle size={16} />} color="#2de2e6">
            {t(ui.identity.years)}
          </Fact>
          <Fact icon={<IconBriefcase size={16} />} color="#3d8bff">
            {t(ui.identity.companies)}
          </Fact>
          <Fact icon={<IconCheck size={16} />} color="#ffd166">
            {t(ui.identity.certified)}
          </Fact>
          <Fact icon={<IconGlobe size={16} />} color="#b69cff">
            {t(ui.identity.langs)}
          </Fact>
        </ul>
      </Section>
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" className="btn btn-warm" onClick={() => void goToPlanet('contact')}>
          <IconMail size={16} /> {t(ui.identity.contactMe)}
        </button>
        <a className="btn btn-soft" href={asset(profile.resumeFile)} download={profile.resumeFile}>
          <IconDownload size={16} /> {t(ui.contact.download)}
        </a>
      </div>
    </>
  );
}

function AIContent() {
  const t = useT();
  const steps = ui.ai.flow;
  return (
    <>
      <Lead>{t(ui.ai.intro)}</Lead>
      <Section title={t(ui.ai.flowTitle)}>
        <ol className="relative space-y-2.5 pl-1">
          <span aria-hidden="true" className="flow-line absolute bottom-4 left-[19px] top-4 w-[2px] rounded-full" style={{ backgroundSize: '100% 200%' }} />
          {steps.map((s, i) => (
            <li key={i} className="relative flex items-center gap-3">
              <span
                className="z-[1] grid h-9 w-9 shrink-0 place-items-center rounded-full font-mono text-xs font-bold text-[#0b0f33]"
                style={{ background: ['#ff6fb5', '#d38cff', '#a66bff', '#7f8dff', '#4cc9ff', '#2de2e6'][i] }}
              >
                {i + 1}
              </span>
              <span className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-sm text-[#e8ebff]">{t(s)}</span>
            </li>
          ))}
        </ol>
      </Section>
      <Section title={t(ui.panel.skills)}>
        <Chips
          color="#ff6fb5"
          items={[...group('ai').slice(0, 2), same('Microsoft Copilot'), same('Microsoft Power Automate'), group('ai')[2], same('Python'), ui.ai.apis]}
        />
      </Section>
      <Section title={t(ui.panel.where)}>
        <RoleCard exp={currentRole} color="#ff6fb5" />
      </Section>
    </>
  );
}

function CloudContent() {
  const t = useT();
  const regions = [
    { name: 'AWS', color: '#ff9f43' },
    { name: 'Azure', color: '#4d8dff' },
    { name: 'GCP', color: '#3ee6a0' },
  ];
  return (
    <>
      <Lead>{t(ui.cloud.intro)}</Lead>
      <Section title={t(ui.cloud.regions)}>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <svg viewBox="0 0 300 170" className="w-full" role="img" aria-label="AWS · Azure · GCP → MicroStrategy (Kubernetes)">
            <defs>
              <linearGradient id="cl-link" x1="0" x2="1">
                <stop offset="0" stopColor="#84f7ff" />
                <stop offset="1" stopColor="#d6aaff" />
              </linearGradient>
              <radialGradient id="cl-hub">
                <stop offset="0" stopColor="#2de2e6" stopOpacity="0.55" />
                <stop offset="1" stopColor="#2de2e6" stopOpacity="0" />
              </radialGradient>
            </defs>
            {regions.map((r, i) => {
              const [x, y] = [
                [58, 30],
                [242, 30],
                [150, 146],
              ][i];
              return (
                <g key={r.name}>
                  <line x1={x} y1={y} x2={150} y2={84} stroke="url(#cl-link)" strokeWidth="2" strokeDasharray="5 5" className="flow-dash" />
                  <rect x={x - 38} y={y - 15} width="76" height="30" rx="15" fill="#0d1240" stroke={r.color} strokeWidth="1.5" />
                  <circle cx={x - 22} cy={y} r="4.5" fill={r.color} />
                  <text x={x + 6} y={y + 4.5} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700" fontFamily="Outfit Variable, sans-serif">
                    {r.name}
                  </text>
                </g>
              );
            })}
            <circle cx="150" cy="84" r="34" fill="url(#cl-hub)" />
            <circle cx="150" cy="84" r="17" fill="#0d1240" stroke="#2de2e6" strokeWidth="2" />
            <g stroke="#84f7ff" strokeWidth="1.6" strokeLinecap="round">
              {Array.from({ length: 7 }, (_, k) => {
                const a = (k / 7) * Math.PI * 2;
                return <line key={k} x1={150 + Math.cos(a) * 4} y1={84 + Math.sin(a) * 4} x2={150 + Math.cos(a) * 11} y2={84 + Math.sin(a) * 11} />;
              })}
            </g>
            <circle cx="150" cy="84" r="3" fill="#84f7ff" />
          </svg>
          <p className="text-center text-xs text-[#b9c3f5]">
            {t(ui.cloud.deployments)} · {t(ui.cloud.k8s)}
          </p>
        </div>
      </Section>
      <Section title={t(ui.panel.highlights)}>
        <Bullets items={seniorCloudRole.bullets.slice(0, 2)} accent="#2de2e6" />
      </Section>
      <Section title={t(ui.panel.skills)}>
        <Chips color="#2de2e6" items={[...group('cloud'), same('Kubernetes')]} />
        <p className="mt-3 inline-flex items-center gap-2 text-sm text-[#ffe3a3]">
          <IconCheck size={16} /> {t(education.certifications[0].title)}
        </p>
      </Section>
    </>
  );
}

function DevOpsContent() {
  const t = useT();
  return (
    <>
      <Lead>{t(ui.devops.intro)}</Lead>
      <Section title={t(ui.devops.pipelines)}>
        <div className="space-y-2 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          {ui.devops.lanes.map((lane, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-[44%] shrink-0 text-sm text-[#e8ebff]">{t(lane)}</span>
              <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <span className="flow-line absolute inset-0" style={{ animationDelay: `${i * -0.8}s` }} />
              </span>
              <IconCheck size={16} className="shrink-0 text-[#3ee6a0]" />
            </div>
          ))}
          <p className="pt-1 text-xs text-[#b9c3f5]">{t(ui.devops.cloudMove)}</p>
        </div>
      </Section>
      <Section title={t(ui.devops.toolbox)}>
        <Chips color="#ff8a3d" items={group('devops')} />
      </Section>
      <div className="grid gap-4 sm:grid-cols-2">
        <Section title={t(ui.devops.systems)}>
          <Chips color="#ffd166" items={group('os')} />
        </Section>
        <Section title={t(ui.devops.scripting)}>
          <Chips color="#ff5e5b" items={group('languages')} />
        </Section>
      </div>
      <Section title={t(ui.panel.highlights)}>
        <Bullets items={seniorCloudRole.bullets.slice(2, 5)} accent="#ff8a3d" />
      </Section>
    </>
  );
}

function EngineeringContent() {
  const t = useT();
  const domains = supportRole.bullets[0].sub ?? [];
  const colors = ['#3ee6a0', '#4cc9ff', '#b69cff'];
  return (
    <>
      <Lead>{t(ui.engineering.intro)}</Lead>
      <Section title={t(ui.engineering.domains)}>
        <ul className="grid gap-2">
          {domains.map((d, i) => (
            <li key={i} className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <p className="flex items-center gap-2 font-semibold text-white">
                <span className="dot" style={{ background: colors[i], boxShadow: `0 0 10px ${colors[i]}` }} />
                {t(d.label)}
              </p>
              <p className="mt-1 text-sm text-[#c9d2ff] first-letter:uppercase">{t(d.text)}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t(ui.engineering.incidents)}>
        <Bullets items={[leadRole.bullets[0], leadRole.bullets[1], leadRole.bullets[3]]} accent="#3ee6a0" />
      </Section>
      <Section title={t(ui.engineering.monitoring)}>
        <Bullets items={[seniorCloudRole.bullets[5]]} accent="#ff7a6b" />
      </Section>
      <Section title={t(ui.engineering.stack)}>
        <div className="space-y-3">
          {(['db', 'web', 'monitoring', 'ticketing'] as const).map((id) => {
            const g = skillGroups.find((x) => x.id === id)!;
            return (
              <div key={id}>
                <p className="mb-1.5 text-xs text-[#a9b3e6]">{t(g.label)}</p>
                <Chips color="#3ee6a0" items={g.items} />
              </div>
            );
          })}
        </div>
      </Section>
    </>
  );
}

function CareerContent() {
  const t = useT();
  const step = useStore((s) => s.careerStep);
  const exp = experiences[step] ?? currentRole;
  const anchorColors = ['#4cc9ff', '#3ee6a0', '#b69cff', '#ffb347'];
  return (
    <>
      <Lead>{t(ui.career.intro)}</Lead>
      <Section title={t(ui.career.timeline)}>
        <ol className="relative grid grid-cols-4 gap-1" aria-label={t(ui.career.timeline)}>
          <span aria-hidden="true" className="absolute left-[12%] right-[12%] top-[17px] h-[2px] rounded-full bg-gradient-to-r from-[#4cc9ff] via-[#b69cff] to-[#ffb347] opacity-70" />
          {experiences.map((e, i) => (
            <li key={e.id} className="timeline-step relative" aria-current={i === step ? 'step' : undefined}>
              <button
                type="button"
                className="group flex w-full flex-col items-center gap-1.5 rounded-xl px-1 py-1 text-center hover:bg-white/5"
                onClick={() => setState({ careerStep: i })}
                aria-pressed={i === step}
                aria-label={`${e.year} · ${t(e.title)}`}
              >
                <span
                  className="node grid h-9 w-9 place-items-center rounded-full border-2 font-mono text-[10px] font-bold text-[#0b0f33] transition-transform"
                  style={{ background: anchorColors[i], borderColor: i === step ? '#fff' : 'transparent', color: '#0b0f33' }}
                >
                  {e.current ? '★' : i + 1}
                </span>
                <span className={`font-mono text-[11px] ${i === step ? 'text-white' : 'text-[#a9b3e6]'}`}>{e.year}</span>
                <span className={`line-clamp-2 text-[11px] leading-tight ${i === step ? 'text-white' : 'text-[#b9c3f5]'}`}>{t(e.title).replace(' (AI/Automation Solutions)', '')}</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-center text-xs text-[#9aa6dd]">{t(ui.career.pick)}</p>
      </Section>
      <div className="mt-5" key={exp.id}>
        <div className="rise">
          <RoleCard exp={exp} color={anchorColors[step]} />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button type="button" className="btn btn-soft btn-sm" disabled={step === 0} onClick={() => setState({ careerStep: Math.max(0, step - 1) })}>
          <IconArrowLeft size={14} /> {t(ui.career.prev)}
        </button>
        <span className="font-mono text-xs text-[#a9b3e6]">
          {step + 1} / {CAREER_KEYS.length}
        </span>
        <button type="button" className="btn btn-soft btn-sm" disabled={step === experiences.length - 1} onClick={() => setState({ careerStep: Math.min(experiences.length - 1, step + 1) })}>
          {t(ui.career.next)} <IconArrowRight size={14} />
        </button>
      </div>
    </>
  );
}

function EducationContent() {
  const t = useT();
  return (
    <>
      <Lead>{t(ui.education.intro)}</Lead>
      <Section title={t(ui.education.degrees)}>
        <ul className="grid gap-2">
          {education.degrees.map((d, i) => (
            <li key={d.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-lg font-bold text-[#0b0f33]" style={{ background: i === 0 ? '#ffd166' : '#b69cff' }}>
                {i === 0 ? 'M' : 'L'}
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-[#a9b3e6]">{t(d.kind)}</p>
                <p className="font-semibold text-white">{t(d.title)}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t(ui.education.certification)}>
        <div
          className="flex items-center gap-3 rounded-xl border p-3"
          style={{ borderColor: 'transparent', background: 'linear-gradient(rgba(22,26,80,0.96), rgba(22,26,80,0.96)) padding-box, linear-gradient(120deg,#ffd166,#ff9f43) border-box', borderWidth: 1.5 }}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ff9f43] text-[#0b0f33]">
            <IconCheck size={20} strokeWidth={2.6} />
          </span>
          <p className="font-semibold text-white">{t(education.certifications[0].title)}</p>
        </div>
      </Section>
      <Section title={t(ui.education.languages)}>
        <ul className="grid grid-cols-2 gap-2">
          {spokenLanguages.map((l) => (
            <li key={l.name.en} className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <p className="font-semibold text-white">{t(l.name)}</p>
              <p className="text-sm text-[#c9d2ff]">{t(l.level)}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section title={t(ui.education.interests)}>
        <Chips color="#b69cff" items={interests} />
      </Section>
    </>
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
  const row = 'flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3';
  const ico = 'grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#ff7a6b]/20 text-[#ffb3a8]';
  return (
    <>
      <Lead>{t(ui.contact.intro)}</Lead>
      <ul className="mt-5 grid grid-cols-1 gap-2">
        <li className={row}>
          <span className={ico}>
            <IconMail size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#a9b3e6]">{t(ui.contact.email)}</p>
            <a className="block truncate font-medium text-white hover:underline" href={`mailto:${profile.email}`}>
              {profile.email}
            </a>
          </div>
          <button type="button" className="btn btn-soft btn-sm shrink-0" onClick={() => void copy()} aria-label={t(ui.contact.copy)}>
            {copied ? <IconCheck size={14} /> : <IconCopy size={14} />} {copied ? t(ui.contact.copied) : t(ui.contact.copy)}
          </button>
        </li>
        <li className={row}>
          <span className={ico}>
            <IconPhone size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#a9b3e6]">{t(ui.contact.phone)}</p>
            <a className="font-medium text-white hover:underline" href={profile.phoneHref}>
              {profile.phone}
            </a>
          </div>
        </li>
        <li className={row}>
          <span className={ico}>
            <IconLinkedIn size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[#a9b3e6]">{t(ui.contact.linkedin)}</p>
            <a className="block truncate font-medium text-white hover:underline" href={profile.linkedin} target="_blank" rel="noreferrer">
              {profile.linkedinLabel}
            </a>
          </div>
        </li>
        <li className={row}>
          <span className={ico}>
            <IconPin size={18} />
          </span>
          <div>
            <p className="text-xs text-[#a9b3e6]">{t(ui.contact.location)}</p>
            <p className="font-medium text-white">{t(profile.location)}</p>
          </div>
        </li>
      </ul>
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <a className="btn btn-warm btn-lg" href={`mailto:${profile.email}`}>
          <IconMail size={18} /> {t(ui.contact.send)}
        </a>
        <a className="btn btn-soft btn-lg" href={profile.linkedin} target="_blank" rel="noreferrer">
          <IconLinkedIn size={18} /> {t(ui.contact.openLinkedin)}
        </a>
        <a className="btn btn-primary btn-lg sm:col-span-2" href={asset(profile.resumeFile)} download={profile.resumeFile}>
          <IconDownload size={18} /> {t(ui.contact.download)}
        </a>
      </div>
      <p className="mt-2 text-center text-xs text-[#9aa6dd]">{t(ui.contact.pdfNote)}</p>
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

export const planetColor = (id: PlanetId) => PLANET_BY_ID[id].color;
