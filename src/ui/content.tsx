import type { ReactNode } from 'react';
import type { Bullet, Experience, L10n } from '../data/types';
import { ui } from '../data/ui';
import { useT } from './hooks';

export function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-7 first:mt-0">
      <h3 className="eyebrow mb-3">{title}</h3>
      {children}
    </section>
  );
}

export function Bullets({ items }: { items: Bullet[] }) {
  const t = useT();
  return (
    <ul className="space-y-2.5">
      {items.map((b, i) => (
        <li key={i} className="prose-panel relative pl-4 print:text-black">
          <span aria-hidden="true" className="absolute left-0 top-[0.68em] h-1 w-1 rounded-full bg-[#7d8594]" />
          {t(b.text)}
          {b.sub && (
            <ul className="mt-2 space-y-1.5">
              {b.sub.map((sb, j) => (
                <li key={j} className="text-[13px] leading-relaxed text-[#a9b0bc] print:text-black">
                  <span className="font-medium text-[#e8ebf0] print:text-black">{t(sb.label)}</span> — {t(sb.text)}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Chips({ items }: { items: (L10n | string)[] }) {
  const t = useT();
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((it, i) => (
        <li key={i} className="chip print:text-black">
          {typeof it === 'string' ? it : t(it)}
        </li>
      ))}
    </ul>
  );
}

/** A skill group from the resume: small label, then its tags. */
export function ChipGroup({ label, items }: { label: string; items: (L10n | string)[] }) {
  return (
    <div>
      <p className="mb-1.5 text-[12px] text-[#808897] print:text-black">{label}</p>
      <Chips items={items} />
    </div>
  );
}

export function CurrentBadge({ className = '' }: { className?: string }) {
  const t = useT();
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 px-2 py-px align-[1px] text-[11px] font-medium text-[#e8ebf0] print:text-black ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#f2f4f7]" />
      {t(ui.panel.current)}
    </span>
  );
}

/** Company and dates, with the "Current" tag at the end of the line for the latest role. */
export function RoleMeta({ exp }: { exp: Experience }) {
  const t = useT();
  return (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] leading-snug text-[#9aa2b0] print:text-black">
      <span>
        {exp.company} · {t(exp.period)}
      </span>
      {exp.current && <CurrentBadge />}
    </span>
  );
}

/** Title, company and dates of a role. */
export function RoleHeader({ exp }: { exp: Experience }) {
  const t = useT();
  return (
    <div>
      <h4 className="text-[16px] font-semibold leading-snug text-white print:text-black">{t(exp.title)}</h4>
      <p className="mt-1">
        <RoleMeta exp={exp} />
      </p>
    </div>
  );
}

export function RoleCard({ exp }: { exp: Experience }) {
  return (
    <article>
      <RoleHeader exp={exp} />
      <div className="mt-4">
        <Bullets items={exp.bullets} />
      </div>
    </article>
  );
}

/** Where a group of highlights comes from: "Senior Cloud Support Engineer · MicroStrategy". */
export function Source({ exp }: { exp: Experience }) {
  const t = useT();
  return (
    <p className="mb-3 text-[12px] text-[#808897]">
      {t(exp.title)} · {exp.company}
    </p>
  );
}
