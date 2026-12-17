import type { ReactNode } from 'react';
import type { Bullet, Experience, L10n } from '../data/types';
import { ui } from '../data/ui';
import { useT } from './hooks';

export function Section({ title, children, className = '' }: { title: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-6 ${className}`}>
      <h3 className="eyebrow mb-3">{title}</h3>
      {children}
    </section>
  );
}

export function Bullets({ items, accent = '#84f7ff' }: { items: Bullet[]; accent?: string }) {
  const t = useT();
  return (
    <ul className="space-y-2.5">
      {items.map((b, i) => (
        <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed text-[#d8ddff]">
          <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: accent, boxShadow: `0 0 8px ${accent}` }} />
          <div className="min-w-0">
            {t(b.text)}
            {b.sub && (
              <ul className="mt-2 space-y-1.5 border-l border-white/10 pl-3">
                {b.sub.map((sb, j) => (
                  <li key={j} className="text-[13px] text-[#c5ccf5]">
                    <strong className="font-semibold text-white">{t(sb.label)}</strong> — {t(sb.text)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Chips({ items, color = '#84f7ff' }: { items: (L10n | string)[]; color?: string }) {
  const t = useT();
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((it, i) => (
        <li key={i} className="chip" style={{ borderColor: `${color}55` }}>
          <span className="dot !h-1.5 !w-1.5" style={{ background: color }} />
          {typeof it === 'string' ? it : t(it)}
        </li>
      ))}
    </ul>
  );
}

export function RoleCard({ exp, color = '#84f7ff', compact = false }: { exp: Experience; color?: string; compact?: boolean }) {
  const t = useT();
  return (
    <article
      className="relative rounded-2xl border p-4 md:p-5"
      style={{
        borderColor: exp.current ? 'transparent' : 'rgba(255,255,255,0.12)',
        background: exp.current
          ? `linear-gradient(rgba(22,26,80,0.96), rgba(22,26,80,0.96)) padding-box, linear-gradient(120deg, #ffd166, #ff9fcf, #93b7ff) border-box`
          : 'rgba(255,255,255,0.04)',
        borderWidth: exp.current ? 1.5 : 1,
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="font-display text-lg font-semibold leading-snug text-white">{t(exp.title)}</h4>
          <p className="mt-0.5 text-sm text-[#c9d2ff]">
            <span className="font-medium text-white/90">{exp.company}</span> · {t(exp.period)}
          </p>
        </div>
        {exp.current && (
          <span className="chip !border-[#ffd166]/60 !bg-[#ffd166]/15 font-semibold text-[#ffe3a3]">
            <span className="relative inline-flex h-2 w-2">
              <span className="pulse-ring text-[#ffd166]" />
              <span className="dot !h-2 !w-2 bg-[#ffd166]" />
            </span>
            {t(ui.panel.current)}
          </span>
        )}
      </div>
      {!compact && (
        <div className="mt-4">
          <Bullets items={exp.bullets} accent={exp.current ? '#ffd166' : color} />
        </div>
      )}
    </article>
  );
}
