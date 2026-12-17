import { useShallow } from 'zustand/react/shallow';
import { anchorsOf, CAREER_KEYS } from '../data/anchors';
import { PLANETS, PLANET_BY_ID } from '../data/planets';
import { experiences } from '../data/resume';
import { useStore, setState } from '../state/store';
import { destination } from '../systems/destination';
import { goToPlanet } from '../systems/director';
import { useT } from './hooks';
import { IconCheck, IconChevron } from './icons';
import { overlay } from './overlayRegistry';

/** One small name tag per planet (no numbers, no distances). */
function PlanetLabels() {
  const t = useT();
  const visited = useStore((s) => s.visited);
  return (
    <>
      {PLANETS.map((p) => (
        <div
          key={p.id}
          className="world-label"
          data-visible="0"
          ref={(el) => {
            if (el) overlay.labels.set(p.id, el);
            else overlay.labels.delete(p.id);
          }}
        >
          <button type="button" className="pill" onClick={() => void goToPlanet(p.id)} tabIndex={-1} aria-hidden="true">
            <span className="dot !h-1.5 !w-1.5" style={{ background: p.color2 }} />
            {t(p.short)}
            {visited.includes(p.id) && <IconCheck size={12} className="visited" />}
          </button>
          <div className="stem" />
        </div>
      ))}
    </>
  );
}

/** Points towards the destination when it is off-screen. */
function EdgeArrow() {
  const t = useT();
  const target = useStore((s) => destination(s));
  const p = target ? PLANET_BY_ID[target] : null;
  return (
    <div
      className="edge-arrow"
      data-visible="0"
      aria-hidden="true"
      ref={(el) => {
        overlay.arrow = el;
      }}
    >
      <div className="ring">
        <span className="chev grid place-items-center">
          <IconChevron size={18} strokeWidth={2.4} />
        </span>
      </div>
      <div className="info">{p && t(p.short)}</div>
    </div>
  );
}

/** Year tags on the four Career stations: click one to read that role. */
function CareerTags() {
  const t = useT();
  const { active, phase, careerStep } = useStore(useShallow((s) => ({ active: s.active, phase: s.phase, careerStep: s.careerStep })));
  if (active !== 'career' || (phase !== 'landed' && phase !== 'landing')) return null;
  return (
    <>
      {anchorsOf('career').map((a) => {
        const index = CAREER_KEYS.indexOf(a.key);
        const exp = experiences[index];
        if (!exp) return null;
        const key = `career:${a.key}`;
        const selected = index === careerStep;
        return (
          <div
            key={key}
            className="hotspot"
            data-visible="0"
            data-selected={selected ? '1' : '0'}
            ref={(el) => {
              if (el) overlay.hotspots.set(key, { el, anchor: a });
              else overlay.hotspots.delete(key);
            }}
          >
            <button type="button" className="tag" onClick={() => setState({ careerStep: index })} aria-pressed={selected} aria-label={`${exp.year} · ${t(exp.title)}`}>
              {exp.year}
            </button>
            <div className="stem" />
          </div>
        );
      })}
    </>
  );
}

export function WorldLabels() {
  const classicOpen = useStore((s) => s.classic.open);
  return (
    <div className="no-print pointer-events-none fixed inset-0 z-[5] overflow-hidden" style={{ display: classicOpen ? 'none' : undefined }}>
      <div className="pointer-events-auto">
        <PlanetLabels />
        <EdgeArrow />
        <CareerTags />
      </div>
    </div>
  );
}
