import { useShallow } from 'zustand/react/shallow';
import { anchorsOf, CAREER_KEYS } from '../data/anchors';
import { PLANETS, PLANET_BY_ID } from '../data/planets';
import { useStore, setState } from '../state/store';
import { destination } from '../systems/destination';
import { goToPlanet } from '../systems/director';
import { useT } from './hooks';
import { IconCheck, IconChevron } from './icons';
import { overlay } from './overlayRegistry';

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
            if (el) overlay.labels.set(p.id, { root: el, dist: el.querySelector('[data-dist]') });
            else overlay.labels.delete(p.id);
          }}
        >
          <button type="button" className="pill" onClick={() => void goToPlanet(p.id)} tabIndex={-1} aria-hidden="true">
            <span className="num" style={{ background: p.color2 }}>
              {String(p.order).padStart(2, '0')}
            </span>
            <span className="text-[13px] font-semibold text-white">{t(p.short)}</span>
            {visited.includes(p.id) && <IconCheck size={14} className="visited" />}
            <span data-dist className="font-mono text-[11px] text-[#a9b3e6]" />
          </button>
          <div className="stem" />
        </div>
      ))}
    </>
  );
}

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
        overlay.arrowDist = el?.querySelector('[data-dist]') ?? null;
      }}
    >
      <div className="ring">
        <span className="chev grid place-items-center">
          <IconChevron size={22} strokeWidth={2.6} />
        </span>
      </div>
      <div className="info">
        {p && (
          <>
            <span style={{ color: p.color2 }}>{t(p.short)}</span> <span data-dist className="font-mono text-[#a9b3e6]" />
          </>
        )}
      </div>
    </div>
  );
}

function Hotspots() {
  const t = useT();
  const { active, phase, careerStep } = useStore(useShallow((s) => ({ active: s.active, phase: s.phase, careerStep: s.careerStep })));
  if (!active || (phase !== 'landed' && phase !== 'landing')) return null;
  const anchors = anchorsOf(active);
  return (
    <>
      {anchors.map((a) => {
        const key = `${a.planet}:${a.key}`;
        const careerIndex = a.planet === 'career' ? CAREER_KEYS.indexOf(a.key) : -1;
        const selected = careerIndex >= 0 && careerIndex === careerStep;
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
            {careerIndex >= 0 ? (
              <button type="button" className="tag" onClick={() => setState({ careerStep: careerIndex })} aria-pressed={selected}>
                <span className="dot" style={{ background: a.color, boxShadow: `0 0 10px ${a.color}` }} />
                {t(a.text)}
              </button>
            ) : (
              <div className="tag">
                <span className="dot" style={{ background: a.color, boxShadow: `0 0 10px ${a.color}` }} />
                {t(a.text)}
              </div>
            )}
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
        <Hotspots />
      </div>
    </div>
  );
}
