import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PLANET_BY_ID } from '../data/planets';
import { experiences } from '../data/resume';
import type { PlanetId } from '../data/types';
import { setState, useStore } from '../state/store';

/**
 * One small animated illustration per planet, at the top of its information
 * panel. Plain SVG: calm loops in CSS (see "Planet panel illustrations" in
 * index.css) plus two tiny requestAnimationFrame orbits. Decorative only
 * (aria-hidden): every fact stays in the panel text. With reduced motion the
 * loops stop on a finished still.
 */

const W = 400;
const H = 150;
const INK = '#c9ced8';
const DIM = '#7d8594';
const SURF = '#141821';

type Pt = [number, number];
interface SceneProps {
  c: string;
  c2: string;
  uid: string;
  still: boolean;
}

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });
const cycle = (s: number) => ({ ['--T' as string]: `${s}s` }) as CSSProperties;

/** A 24-unit line icon, centred on (x, y). */
function Glyph({ x, y, size, color, width = 1.6, children }: { x: number; y: number; size: number; color: string; width?: number; children: ReactNode }) {
  return (
    <svg
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      overflow="visible"
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const SPARK = <path d="M12 3.5 13.8 10 20.5 12 13.8 14 12 20.5 10.2 14 3.5 12 10.2 10Z" />;
const CLOUD_D = 'M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z';
const USER = (
  <>
    <circle cx="12" cy="8.5" r="3.8" />
    <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
  </>
);
const CODE = <path d="m8.5 7.5-4.5 4.5 4.5 4.5M15.5 7.5l4.5 4.5-4.5 4.5M13.4 5.5l-2.8 13" />;
const TERMINAL = (
  <>
    <rect x="3" y="4.5" width="18" height="15" rx="2.5" />
    <path d="m7.5 9.5 3 2.5-3 2.5M12.5 15h4" />
  </>
);
const CHECK = <path d="m5 12.5 4.5 4.5L19 7.5" />;
const BRIEFCASE = (
  <>
    <rect x="3" y="7.5" width="18" height="12" rx="2.5" />
    <path d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5M3 13h18" />
  </>
);
const PHONE = <path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A17 17 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z" />;
const GLOBE = (
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3Z" />
  </>
);

/** A gear outline round (0, 0): `teeth` flat-topped teeth between two radii. */
function gearPath(teeth: number, rOuter: number, rInner: number) {
  const step = (Math.PI * 2) / teeth;
  const at = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    d += `${i === 0 ? 'M' : 'L'}${at(a - step * 0.25, rInner)} L${at(a - step * 0.13, rOuter)} L${at(a + step * 0.13, rOuter)} L${at(a + step * 0.25, rInner)} `;
    d += `A${rInner} ${rInner} 0 0 1 ${at(a + step * 0.75, rInner)} `;
  }
  return `${d}Z`;
}
const GEAR_D = gearPath(8, 10, 7.3);

/** A four-pointed sparkle centred on (x, y). */
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

/** A few faint stars that twinkle in the background. */
function Stars({ color, at }: { color: string; at: Pt[] }) {
  return (
    <>
      {at.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.4 : 1} fill={color} className="ill-twinkle" style={delay(-i * 0.7)} />
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// 01 Identity: the three fields of the tagline orbit the person who bridges them.

const ORBIT = { cx: 200, cy: 75, rx: 136, ry: 47 };
const ORBIT_TURN = 36; // seconds per revolution

function IdentityScene({ c, c2, uid, still }: SceneProps) {
  const nodes = useRef<(SVGGElement | null)[]>([]);
  useLayoutEffect(() => {
    const place = (t: number) => {
      for (let i = 0; i < 3; i++) {
        const a = 2.5 + (i * Math.PI * 2) / 3 + (t / ORBIT_TURN) * Math.PI * 2;
        const near = 0.5 + 0.5 * Math.sin(a); // 1 at the front (bottom) of the orbit
        const x = ORBIT.cx + Math.cos(a) * ORBIT.rx;
        const y = ORBIT.cy + Math.sin(a) * ORBIT.ry;
        const g = nodes.current[i];
        g?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(0.82 + 0.18 * near).toFixed(3)})`);
        g?.setAttribute('opacity', (0.62 + 0.38 * near).toFixed(3));
      }
    };
    place(0);
    if (still) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      place((now - t0) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [still]);

  const icons: ReactNode[] = [
    <Glyph key="a" x={0} y={0} size={22} color={c2}>
      {SPARK}
    </Glyph>,
    <Glyph key="b" x={0} y={0} size={25} color={c2}>
      <path d={CLOUD_D} />
    </Glyph>,
    <g key="c" className="ill-spin">
      <path d={GEAR_D} fill="none" stroke={c2} strokeWidth="1.4" strokeLinejoin="round" />
      <circle r="2.9" fill="none" stroke={c2} strokeWidth="1.4" />
    </g>,
  ];

  return (
    <>
      <defs>
        <radialGradient id={`${uid}-hub`}>
          <stop offset="0" stopColor={c} stopOpacity="0.42" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      </defs>
      <Stars color={INK} at={[[34, 26], [78, 124], [132, 18], [270, 130], [318, 20], [368, 112], [362, 44], [40, 98]]} />
      <ellipse cx={ORBIT.cx} cy={ORBIT.cy} rx={ORBIT.rx} ry={ORBIT.ry} fill="none" stroke={DIM} strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="1 6" strokeLinecap="round" />
      <g className="ill-pop">
        <circle cx={ORBIT.cx} cy={ORBIT.cy} r={48} fill={`url(#${uid}-hub)`} className="ill-breathe" />
        <circle cx={ORBIT.cx} cy={ORBIT.cy} r={28.5} fill="none" stroke={c} strokeOpacity="0.6" strokeWidth="1.2" strokeDasharray="2.5 5.5" className="ill-spin" />
        <circle cx={ORBIT.cx} cy={ORBIT.cy} r={22} fill={SURF} stroke={c} strokeWidth="1.6" />
        <Glyph x={ORBIT.cx} y={ORBIT.cy} size={24} color={INK}>
          {USER}
        </Glyph>
      </g>
      {icons.map((icon, i) => (
        <g
          key={i}
          ref={(el) => {
            nodes.current[i] = el;
          }}
        >
          <circle r={19.5} fill={SURF} stroke={INK} strokeOpacity="0.4" strokeWidth="1.2" />
          {icon}
        </g>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// 02 AI & Automation: a chip turns incoming data into finished tasks.

function AIScene({ c, c2 }: SceneProps) {
  const ys = [63, 75, 87];
  const tasks = [40, 75, 110];
  const step = 0.45;
  return (
    <g style={cycle(5.2)}>
      {ys.map((y, i) => (
        <g key={`in${i}`}>
          <path d={`M46 ${y}H93`} stroke={DIM} strokeOpacity="0.55" strokeWidth="1.2" />
          <path d={`M46 ${y}H93`} stroke={c2} strokeWidth="1.6" strokeLinecap="round" className="ill-flow" style={delay(-i * 0.6)} />
          <circle cx={43} cy={y} r={2.8} fill={SURF} stroke={DIM} strokeWidth="1.2" />
        </g>
      ))}
      {ys.map((y, i) => {
        const p = `M167 ${y}C207 ${y} 212 ${tasks[i]} 252 ${tasks[i]}`;
        return (
          <g key={`out${i}`}>
            <path d={p} fill="none" stroke={DIM} strokeOpacity="0.5" strokeWidth="1.2" />
            <path d={p} fill="none" stroke={c2} strokeWidth="2.2" strokeLinecap="round" pathLength={100} className="ill-travel" style={delay(i * step)} />
          </g>
        );
      })}

      <g className="ill-pop">
        {ys.map((y) => (
          <path key={`p${y}`} d={`M93 ${y}H100M160 ${y}H167`} stroke={DIM} strokeWidth="1.6" strokeLinecap="round" />
        ))}
        {[115, 130, 145].map((x) => (
          <path key={`q${x}`} d={`M${x} 38V45M${x} 105V112`} stroke={DIM} strokeWidth="1.6" strokeLinecap="round" />
        ))}
        <rect x={100} y={45} width={60} height={60} rx={11} fill={SURF} stroke={c} strokeWidth="1.6" />
        <rect x={111} y={56} width={38} height={38} rx={7} fill={c} fillOpacity="0.16" stroke={c} strokeOpacity="0.45" className="ill-breathe" />
        <Glyph x={130} y={75} size={25} color={c2}>
          {SPARK}
        </Glyph>
      </g>

      {tasks.map((y, i) => (
        <g key={`t${i}`} className="ill-pop" style={delay(0.08 * (i + 1))}>
          <rect x={252} y={y - 12} width={100} height={24} rx={12} fill={SURF} stroke={INK} strokeOpacity="0.3" strokeWidth="1.2" />
          <circle cx={266} cy={y} r={6.5} fill="none" stroke={DIM} strokeWidth="1.2" />
          <path d={`M282 ${y - 3.5}H334`} stroke={DIM} strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />
          <path d={`M282 ${y + 3.5}H314`} stroke={DIM} strokeOpacity="0.38" strokeWidth="3" strokeLinecap="round" />
          <g className="ill-done" style={delay(i * step)}>
            <rect x={252} y={y - 12} width={100} height={24} rx={12} fill="none" stroke={c} strokeOpacity="0.8" strokeWidth="1.3" />
            <circle cx={266} cy={y} r={6.5} fill={c} />
            <path
              d={`M262.8 ${y + 0.2}l2.2 2.2 4.2-4.6`}
              fill="none"
              stroke="#fff"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
              className="ill-tick"
              style={delay(i * step)}
            />
          </g>
        </g>
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------
// 03 Cloud: three clouds kept in sync with the servers below them.

function CloudScene({ c, c2 }: SceneProps) {
  const cols = [
    { x: 96, y: 50, main: false },
    { x: 200, y: 44, main: true },
    { x: 304, y: 50, main: false },
  ];
  return (
    <>
      <Stars color={INK} at={[[30, 30], [372, 26], [150, 16], [252, 14], [44, 82], [358, 84]]} />
      <path d="M38 113H362" stroke={DIM} strokeOpacity="0.4" strokeWidth="1.2" />
      <path d="M38 113H362" stroke={c2} strokeOpacity="0.8" strokeWidth="1.4" strokeLinecap="round" className="ill-flow" />
      <path d="M126 36Q150 18 172 30M228 30Q250 18 274 36" fill="none" stroke={DIM} strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M126 36Q150 18 172 30M228 30Q250 18 274 36" fill="none" stroke={c2} strokeWidth="1.5" strokeLinecap="round" className="ill-flow rev" />
      {cols.map((k, i) => (
        <g key={i}>
          <path d={`M${k.x} ${k.y + 10}V102`} stroke={DIM} strokeOpacity="0.5" strokeWidth="1.2" />
          <path d={`M${k.x} ${k.y + 10}V102`} stroke={c2} strokeWidth="1.6" strokeLinecap="round" className={i === 1 ? 'ill-flow' : 'ill-flow rev'} style={delay(-i * 0.5)} />
          <g className="ill-pop" style={delay(0.06 * i)}>
            <rect x={k.x - 25} y={102} width={50} height={22} rx={5} fill={SURF} stroke={INK} strokeOpacity="0.45" strokeWidth="1.2" />
            <circle cx={k.x - 15} cy={113} r={2.1} fill={c} className="blink" style={delay(i * 0.55)} />
            <circle cx={k.x - 8} cy={113} r={2.1} fill={DIM} className="blink" style={delay(i * 0.55 + 0.8)} />
            <path d={`M${k.x - 1} 113H${k.x + 15}`} stroke={DIM} strokeOpacity="0.6" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <g className="ill-float" style={delay(-i * 1.7)}>
            <Glyph x={k.x} y={k.y} size={k.main ? 70 : 62} color={k.main ? c : INK} width={0.72}>
              <path d={CLOUD_D} fill={SURF} strokeOpacity={k.main ? 1 : 0.7} />
              {k.main && <path d={CLOUD_D} fill={c} fillOpacity="0.16" stroke="none" />}
            </Glyph>
          </g>
        </g>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// 04 DevOps: a light runs round the infinity loop, lighting each stage.

const LOOP8 = (() => {
  const n = 180;
  const a = 112;
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2;
    const s = Math.sin(t);
    const k = 1 + s * s;
    pts.push([200 + (a * Math.cos(t)) / k, 75 + (a * s * Math.cos(t)) / k]);
  }
  const lens = [0];
  for (let i = 1; i <= n; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = lens[n];
  const at = (f: number): Pt => {
    const want = f * total;
    let i = 1;
    while (i < n && lens[i] < want) i++;
    const u = (want - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
  };
  return { d: `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`, at };
})();

function DevOpsScene({ c, c2 }: SceneProps) {
  const T = 8;
  const head = 16; // comet length, in hundredths of the loop
  const comet: CSSProperties = { strokeDasharray: `${head} ${100 - head}`, animationDuration: `${T}s` };
  return (
    <>
      <Stars color={INK} at={[[36, 24], [364, 30], [52, 120], [350, 124], [200, 16], [200, 136]]} />
      <path d={LOOP8.d} fill="none" stroke="#fff" strokeOpacity="0.045" strokeWidth="14" strokeLinejoin="round" />
      <path d={LOOP8.d} fill="none" stroke={DIM} strokeOpacity="0.6" strokeWidth="1.2" strokeLinejoin="round" />
      <path d={LOOP8.d} fill="none" stroke={c} strokeOpacity="0.35" strokeWidth="7" strokeLinecap="round" pathLength={100} className="ill-orbit" style={comet} />
      <path d={LOOP8.d} fill="none" stroke={c2} strokeWidth="2.4" strokeLinecap="round" pathLength={100} className="ill-orbit" style={comet} />
      {Array.from({ length: 8 }, (_, k) => {
        const f = (k + 0.5) / 8;
        const [x, y] = LOOP8.at(f);
        // in step with the comet: its head reaches f*100 at T*(f - head/100)
        const hit: CSSProperties = { animationDuration: `${T}s`, animationDelay: `${(T * (f - head / 100) - T).toFixed(2)}s` };
        return (
          <g key={k}>
            <circle cx={x} cy={y} r={3.3} fill={SURF} stroke={INK} strokeOpacity="0.55" strokeWidth="1.1" />
            <circle cx={x} cy={y} r={3.8} fill={c2} className="ill-hit" style={hit} />
          </g>
        );
      })}
      <g className="ill-pop">
        <Glyph x={134} y={75} size={26} color={INK}>
          {CODE}
        </Glyph>
        <Glyph x={266} y={75} size={26} color={INK}>
          {TERMINAL}
        </Glyph>
      </g>
    </>
  );
}

// ---------------------------------------------------------------------------
// 05 Engineering: a live monitoring chart fed by a server and a database.

const BEAT = 72;
const BEAT_SHAPE: Pt[] = [
  [0, 0],
  [16, -1],
  [24, -5],
  [30, 5],
  [36, -25],
  [42, 14],
  [48, -3],
  [58, -1],
  [72, 0],
];
const BEAT_D = (() => {
  let d = '';
  for (let k = -1; k < 4; k++) {
    BEAT_SHAPE.forEach(([x, y], j) => {
      if (k > -1 && j === 0) return;
      d += `${d ? 'L' : 'M'}${128 + k * BEAT + x} ${92 + y}`;
    });
  }
  return d;
})();
const BEAT_AREA = `${BEAT_D}L${128 + 4 * BEAT} 120L${128 - BEAT} 120Z`;

function EngineeringScene({ c, c2, uid }: SceneProps) {
  return (
    <>
      <defs>
        <clipPath id={`${uid}-chart`}>
          <rect x={126} y={48} width={148} height={70} />
        </clipPath>
        <linearGradient id={`${uid}-area`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c} stopOpacity="0.32" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M92 75H118M308 75H282" stroke={DIM} strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M92 75H118" stroke={c2} strokeWidth="1.6" strokeLinecap="round" className="ill-flow" />
      <path d="M308 75H282" stroke={c2} strokeWidth="1.6" strokeLinecap="round" className="ill-flow" style={delay(-0.7)} />

      <g className="ill-pop" style={delay(0.05)}>
        {[47, 67, 87].map((y, i) => (
          <g key={y}>
            <rect x={44} y={y} width={48} height={16} rx={3.5} fill={SURF} stroke={INK} strokeOpacity="0.45" strokeWidth="1.2" />
            <circle cx={53} cy={y + 8} r={2} fill={c} className="blink" style={delay(i * 0.45)} />
            <circle cx={60} cy={y + 8} r={2} fill={DIM} className="blink" style={delay(i * 0.45 + 0.8)} />
            <path d={`M67 ${y + 8}H84`} stroke={DIM} strokeOpacity="0.6" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ))}
      </g>

      <g className="ill-pop" style={delay(0.1)}>
        <path d="M308 50V100A22 7 0 0 0 352 100V50" fill={SURF} stroke={INK} strokeOpacity="0.55" strokeWidth="1.2" />
        <ellipse cx={330} cy={50} rx={22} ry={7} fill={SURF} stroke={INK} strokeOpacity="0.55" strokeWidth="1.2" />
        {[67, 84].map((y) => (
          <path key={y} d={`M308 ${y}A22 7 0 0 0 352 ${y}`} fill="none" stroke={INK} strokeOpacity="0.35" strokeWidth="1.2" />
        ))}
        {[50, 67, 84].map((y, i) => (
          <path key={`h${y}`} d={`M308 ${y}A22 7 0 0 0 352 ${y}`} fill="none" stroke={c2} strokeWidth="1.5" className="ill-wave" style={delay(i * 0.35)} />
        ))}
      </g>

      <g className="ill-pop">
        <rect x={118} y={28} width={164} height={94} rx={10} fill={SURF} stroke={INK} strokeOpacity="0.5" strokeWidth="1.3" />
        <path d="M118 44H282" stroke={DIM} strokeOpacity="0.35" strokeWidth="1" />
        {[130, 139, 148].map((x) => (
          <circle key={x} cx={x} cy={36} r={2.3} fill={DIM} fillOpacity="0.7" />
        ))}
        <path d="M240 36H256" stroke={DIM} strokeOpacity="0.55" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx={268} cy={36} r={3} fill={c} className="blink" />
        {[68, 84, 100].map((y) => (
          <path key={y} d={`M126 ${y}H274`} stroke={DIM} strokeOpacity="0.16" strokeWidth="1" />
        ))}
        <g clipPath={`url(#${uid}-chart)`}>
          <g className="ill-scroll">
            <path d={BEAT_AREA} fill={`url(#${uid}-area)`} />
            <path d={BEAT_D} fill="none" stroke={c2} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
      </g>
    </>
  );
}

// ---------------------------------------------------------------------------
// 06 Career: the path so far, in step with the role open in the panel.

/** A smooth (Catmull-Rom) curve through the points, and each point's share of its length. */
function smoothPath(pts: Pt[]) {
  const P = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  const lens = [0];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    const k1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const k2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${k1[0].toFixed(1)} ${k1[1].toFixed(1)} ${k2[0].toFixed(1)} ${k2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    let len = 0;
    let prev = p1;
    for (let s = 1; s <= 24; s++) {
      const t = s / 24;
      const m = 1 - t;
      const q: Pt = [
        m * m * m * p1[0] + 3 * m * m * t * k1[0] + 3 * m * t * t * k2[0] + t * t * t * p2[0],
        m * m * m * p1[1] + 3 * m * m * t * k1[1] + 3 * m * t * t * k2[1] + t * t * t * p2[1],
      ];
      len += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
      prev = q;
    }
    lens.push(lens[i] + len);
  }
  const total = lens[lens.length - 1] || 1;
  return { d, fracs: lens.map((l) => l / total) };
}

function CareerScene({ c, c2 }: SceneProps) {
  const step = useStore((s) => s.careerStep);
  const n = experiences.length;
  const pts = useMemo<Pt[]>(
    () =>
      experiences.map((_, i) => {
        const u = n > 1 ? i / (n - 1) : 0.5;
        return [64 + u * 272, 106 - u * 58 - Math.sin(u * Math.PI) * 6];
      }),
    [n],
  );
  const { d, fracs } = useMemo(() => smoothPath(pts), [pts]);
  // Starts at the first role and moves to the open one, so the line grows on arrival.
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = window.setTimeout(() => setShown(step), 80);
    return () => window.clearTimeout(id);
  }, [step]);
  const ease = 'cubic-bezier(0.3, 0.7, 0.2, 1)';
  const [mx, my] = pts[shown];
  const last = pts[n - 1];

  return (
    <>
      <Stars color={INK} at={[[30, 24], [120, 20], [210, 18], [372, 120], [300, 132], [180, 132]]} />
      <path d={d} fill="none" stroke={DIM} strokeOpacity="0.5" strokeWidth="1.4" strokeLinecap="round" />
      <path
        d={`M${last[0]} ${last[1]}Q${last[0] + 22} ${last[1] - 6} ${last[0] + 42} ${last[1] - 22}`}
        fill="none"
        stroke={DIM}
        strokeOpacity="0.6"
        strokeWidth="1.4"
        strokeDasharray="1 5"
        strokeLinecap="round"
      />
      <path
        d={d}
        fill="none"
        stroke={c}
        strokeWidth="2.6"
        strokeLinecap="round"
        pathLength={100}
        style={{ strokeDasharray: '100 100', strokeDashoffset: 100 - fracs[shown] * 100, transition: `stroke-dashoffset 0.9s ${ease}` }}
      />
      {pts.map(([x, y], i) => {
        const reached = i <= shown;
        const active = i === step;
        return (
          <g key={i} style={{ cursor: 'pointer' }} onClick={() => setState({ careerStep: i })}>
            <circle cx={x} cy={y} r={18} fill="transparent" />
            {i === n - 1 && <circle cx={x} cy={y} r={11.5} fill="none" stroke={c} strokeOpacity="0.5" strokeWidth="1.1" strokeDasharray="2 3" />}
            {active && <circle cx={x} cy={y} r={8} fill="none" stroke={c} strokeWidth="1.5" className="ill-ping" />}
            <circle
              cx={x}
              cy={y}
              r={active ? 6.5 : 5}
              fill={reached ? c : SURF}
              stroke={reached ? c : DIM}
              strokeWidth="1.5"
              style={{ transition: 'fill 0.4s, stroke 0.4s' }}
            />
            <text
              x={x}
              y={y + 25}
              textAnchor="middle"
              fontSize="12.5"
              fontWeight="600"
              fill={active ? '#ffffff' : '#808897'}
              style={{ fontVariantNumeric: 'tabular-nums', transition: 'fill 0.3s' }}
            >
              {experiences[i].year}
            </text>
          </g>
        );
      })}
      <g style={{ transform: `translate(${mx}px, ${my - 31}px)`, transition: `transform 0.9s ${ease}` }}>
        <g className="ill-float">
          <path d="M0 11V21" stroke={c} strokeOpacity="0.7" strokeWidth="1.3" />
          <rect x={-16} y={-11} width={32} height={22} rx={7} fill={SURF} stroke={c} strokeWidth="1.4" />
          <Glyph x={0} y={0} size={15} color={c2} width={1.8}>
            {BRIEFCASE}
          </Glyph>
        </g>
      </g>
    </>
  );
}

// ---------------------------------------------------------------------------
// 07 Education: a floating graduation cap between books and a certificate.

function EducationScene({ c, c2, uid }: SceneProps) {
  return (
    <>
      <defs>
        <clipPath id={`${uid}-badge`}>
          <circle cx={318} cy={62} r={22} />
        </clipPath>
      </defs>
      <Stars color={INK} at={[[30, 26], [370, 22], [110, 22], [372, 128], [28, 128], [250, 134]]} />

      <g className="ill-pop" style={delay(0.05)}>
        <rect x={50} y={104} width={80} height={14} rx={3} fill={SURF} stroke={INK} strokeOpacity="0.5" strokeWidth="1.2" />
        <path d="M60 104V118" stroke={DIM} strokeOpacity="0.6" strokeWidth="1.2" />
        <path d="M69 111H104" stroke={DIM} strokeOpacity="0.5" strokeWidth="2.4" strokeLinecap="round" />
        <rect x={58} y={90} width={70} height={14} rx={3} fill={SURF} stroke={DIM} strokeWidth="1.2" />
        <path d="M68 90V104" stroke={DIM} strokeOpacity="0.6" strokeWidth="1.2" />
        <path d="M77 97H108" stroke={DIM} strokeOpacity="0.45" strokeWidth="2.4" strokeLinecap="round" />
        <rect x={54} y={76} width={72} height={14} rx={3} fill={SURF} stroke={c} strokeWidth="1.3" />
        <rect x={54} y={76} width={72} height={14} rx={3} fill={c} fillOpacity="0.18" />
        <path d="M64 76V90" stroke={c} strokeOpacity="0.7" strokeWidth="1.2" />
        <path d="M73 83H104" stroke={c2} strokeOpacity="0.7" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      <ellipse cx={200} cy={124} rx={44} ry={5} fill="#ffffff" fillOpacity="0.07" className="ill-shadow" />
      <g className="ill-float">
        <path d="M170 63V80C170 91 230 91 230 80V63" fill={SURF} stroke={INK} strokeOpacity="0.6" strokeWidth="1.3" />
        <path d="M200 35 256 54 200 73 144 54Z" fill={SURF} stroke={c} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M200 35 256 54 200 73 144 54Z" fill={c} fillOpacity="0.16" />
        <path d="M200 54 240 61" stroke={c2} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx={200} cy={54} r={2.8} fill={c2} />
        <g transform="translate(240 61)">
          <g className="ill-swing">
            <path d="M0 0V19" stroke={c2} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M-3.2 18H3.2L4.6 28H-4.6Z" fill={c2} />
          </g>
        </g>
      </g>

      <g className="ill-pop" style={delay(0.15)}>
        <path d="M309 80 301 111 308.5 107 313 114 318 84ZM327 80 335 111 327.5 107 323 114 318 84Z" fill={c} fillOpacity="0.3" stroke={c} strokeWidth="1.1" strokeLinejoin="round" />
        <circle cx={318} cy={62} r={22} fill={SURF} stroke={c} strokeWidth="1.6" />
        <circle cx={318} cy={62} r={15.5} fill="none" stroke={DIM} strokeOpacity="0.7" strokeWidth="1.1" />
        <Glyph x={318} y={62} size={18} color={c2} width={2}>
          {CHECK}
        </Glyph>
        <g clipPath={`url(#${uid}-badge)`}>
          <g className="ill-shine">
            <rect x={313} y={32} width={10} height={60} fill="#ffffff" fillOpacity="0.16" transform="rotate(22 318 62)" />
          </g>
        </g>
      </g>

      {[
        [148, 30, 5],
        [262, 28, 4],
        [250, 104, 3.5],
        [166, 100, 3],
      ].map(([x, y, r], i) => (
        <path key={i} d={sparkle(x, y, r)} fill={c2} className="ill-twinkle" style={delay(i * 0.8)} />
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// 08 Contact: a paper plane circles the envelope; phone and web send signals.

const LOOP = { cx: 200, cy: 79, rx: 104, ry: 44 };
const PLANE_TURN = 11; // seconds per loop

function ContactScene({ c, c2, still }: SceneProps) {
  const plane = useRef<SVGGElement>(null);
  const trail = useRef<(SVGCircleElement | null)[]>([]);
  useLayoutEffect(() => {
    const point = (a: number): Pt => [LOOP.cx + Math.cos(a) * LOOP.rx, LOOP.cy + Math.sin(a) * LOOP.ry];
    const place = (t: number) => {
      // clockwise from the left: over the top, round the right, back underneath
      const a = Math.PI * 1.18 + (t / PLANE_TURN) * Math.PI * 2;
      const [x, y] = point(a);
      const heading = (Math.atan2(LOOP.ry * Math.cos(a), -LOOP.rx * Math.sin(a)) * 180) / Math.PI;
      const near = 0.5 + 0.5 * Math.sin(a);
      plane.current?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${heading.toFixed(1)}) scale(${(0.8 + 0.3 * near).toFixed(3)})`);
      trail.current.forEach((dot, k) => {
        const [tx, ty] = point(a - 0.1 * (k + 1));
        dot?.setAttribute('cx', tx.toFixed(2));
        dot?.setAttribute('cy', ty.toFixed(2));
      });
    };
    place(0);
    if (still) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      place((now - t0) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [still]);

  const waves = (cx: number, from: number, to: number) =>
    [25, 32].map((r, i) => {
      const a0 = (from * Math.PI) / 180;
      const a1 = (to * Math.PI) / 180;
      const d = `M${cx + Math.cos(a0) * r} ${LOOP.cy + Math.sin(a0) * r}A${r} ${r} 0 0 1 ${cx + Math.cos(a1) * r} ${LOOP.cy + Math.sin(a1) * r}`;
      return <path key={`${cx}${r}`} d={d} fill="none" stroke={c2} strokeWidth="1.5" strokeLinecap="round" className="ill-wave" style={delay(i * 0.4)} />;
    });

  return (
    <>
      <Stars color={INK} at={[[30, 24], [370, 26], [200, 14], [40, 132], [362, 134], [126, 136]]} />
      <ellipse cx={LOOP.cx} cy={LOOP.cy} rx={LOOP.rx} ry={LOOP.ry} fill="none" stroke={DIM} strokeOpacity="0.6" strokeWidth="1.3" strokeDasharray="0.1 7" strokeLinecap="round" />

      <g className="ill-pop" style={delay(0.05)}>
        <circle cx={50} cy={LOOP.cy} r={17} fill={SURF} stroke={INK} strokeOpacity="0.4" strokeWidth="1.2" />
        <Glyph x={50} y={LOOP.cy} size={18} color={INK}>
          {PHONE}
        </Glyph>
        {waves(50, -38, 38)}
        <circle cx={350} cy={LOOP.cy} r={17} fill={SURF} stroke={INK} strokeOpacity="0.4" strokeWidth="1.2" />
        <Glyph x={350} y={LOOP.cy} size={19} color={INK}>
          {GLOBE}
        </Glyph>
        {waves(350, 142, 218)}
      </g>

      <g className="ill-pop">
        <rect x={168} y={58} width={64} height={42} rx={6} fill={SURF} stroke={INK} strokeOpacity="0.75" strokeWidth="1.3" />
        <path d="M171 61 200 83 229 61" fill="none" stroke={INK} strokeOpacity="0.75" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M171 97 192 80M229 97 208 80" fill="none" stroke={DIM} strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx={232} cy={58} r={6.5} fill="none" stroke={c} strokeWidth="1.5" className="ill-ping" />
        <circle cx={232} cy={58} r={6} fill={c} />
      </g>

      {[0.55, 0.35, 0.18].map((o, k) => (
        <circle
          key={k}
          ref={(el) => {
            trail.current[k] = el;
          }}
          r={1.7 - k * 0.3}
          fill={c2}
          fillOpacity={o}
        />
      ))}
      <g ref={plane}>
        <path d="M11 0-9-7.5-4 0-9 7.5Z" fill={c2} />
        <path d="M11 0-4 0-7 4.6Z" fill={c} />
      </g>
    </>
  );
}

// ---------------------------------------------------------------------------

const SCENES: Record<PlanetId, (p: SceneProps) => ReactNode> = {
  identity: IdentityScene,
  ai: AIScene,
  cloud: CloudScene,
  devops: DevOpsScene,
  engineering: EngineeringScene,
  career: CareerScene,
  education: EducationScene,
  contact: ContactScene,
};

/** The animated picture at the top of a planet's panel, in that planet's colour. */
export function PlanetIllustration({ id }: { id: PlanetId }) {
  const uid = `ill${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const still = useStore((s) => s.reducedMotion);
  const p = PLANET_BY_ID[id];
  const Scene = SCENES[id];
  return (
    <div className="illus" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} focusable="false">
        <defs>
          <radialGradient id={`${uid}-glow`} cx="50%" cy="45%" r="65%">
            <stop offset="0" stopColor={p.color} stopOpacity="0.13" />
            <stop offset="1" stopColor={p.color} stopOpacity="0" />
          </radialGradient>
          <pattern id={`${uid}-grid`} width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="0.7" fill="#ffffff" fillOpacity="0.06" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill={`url(#${uid}-grid)`} />
        <rect width={W} height={H} fill={`url(#${uid}-glow)`} />
        <Scene c={p.color} c2={p.color2} uid={uid} still={still} />
      </svg>
    </div>
  );
}
