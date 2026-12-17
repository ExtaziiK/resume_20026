import { useRef } from 'react';
import { DOCK, PLANETS, WORLD_RADIUS } from '../data/planets';
import type { PlanetId } from '../data/types';
import { ui } from '../data/ui';
import { nav, ship } from '../state/runtime';
import { getState } from '../state/store';
import { destination } from '../systems/destination';
import { goToPlanet } from '../systems/director';
import { FRAMES } from '../systems/frames';
import { useRaf, useT } from './hooks';

const ORBITS = [...new Set(PLANETS.map((p) => p.orbit.radius))];

/** North-up overview of the whole galaxy; click a planet to fly there. */
export function Minimap({ size = 188 }: { size?: number }) {
  const t = useT();
  const ref = useRef<HTMLCanvasElement>(null);
  const last = useRef(0);
  const hover = useRef<PlanetId | null>(null);
  const scale = (size / 2 - 8) / (WORLD_RADIUS + 12);

  useRaf((now) => {
    if (now - last.current < 66) return;
    last.current = now;
    const cv = ref.current;
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(size * dpr)) {
      cv.width = Math.round(size * dpr);
      cv.height = Math.round(size * dpr);
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const s = getState();
    const c = size / 2;
    const X = (x: number) => c + x * scale;
    const Y = (z: number) => c + z * scale;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // disc
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(90,70,190,0.55)');
    g.addColorStop(0.6, 'rgba(30,36,110,0.5)');
    g.addColorStop(1, 'rgba(14,18,64,0.2)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c, c, c - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // orbits + belt
    ctx.strokeStyle = 'rgba(190,205,255,0.16)';
    for (const r of ORBITS) {
      ctx.beginPath();
      ctx.arc(c, c, r * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(200,180,255,0.18)';
    ctx.lineWidth = 18 * scale;
    ctx.beginPath();
    ctx.arc(c, c, 29 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;

    // core
    const cg = ctx.createRadialGradient(c, c, 0, c, c, 14 * scale + 4);
    cg.addColorStop(0, 'rgba(255,240,190,1)');
    cg.addColorStop(1, 'rgba(255,180,120,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(c, c, 14 * scale + 4, 0, Math.PI * 2);
    ctx.fill();

    // autopilot route
    const path = nav.path;
    if (path && s.autopilot) {
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(132,247,255,0.9)';
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = nav.progress + ((1 - nav.progress) * i) / 40;
        const p = path.getPointAt(Math.min(1, u));
        if (i === 0) ctx.moveTo(X(p.x), Y(p.z));
        else ctx.lineTo(X(p.x), Y(p.z));
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // dock
    ctx.fillStyle = 'rgba(238,240,255,0.8)';
    ctx.fillRect(X(DOCK.position[0]) - 2, Y(DOCK.position[2]) - 2, 4, 4);

    // planets
    const dest = destination(s);
    const pulse = 0.5 + 0.5 * Math.sin(now / 260);
    for (const p of PLANETS) {
      const f = FRAMES[p.id];
      const x = X(f.center.x);
      const y = Y(f.center.z);
      const r = Math.max(3.5, f.R * scale * 1.7);
      if (p.id === dest) {
        ctx.strokeStyle = `rgba(132,247,255,${0.4 + 0.6 * pulse})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r + 3 + pulse * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      ctx.fillStyle = p.color2;
      ctx.shadowColor = p.color2;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      if (s.focused === p.id || hover.current === p.id || s.active === p.id) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r + 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      if (size >= 150) {
        ctx.fillStyle = s.visited.includes(p.id) ? '#0b0f33' : 'rgba(11,15,51,0.85)';
        ctx.font = '700 7px "JetBrains Mono Variable", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(p.order), x, y + 0.5);
      }
    }

    // ship
    const sx = X(ship.pos.x);
    const sy = Y(ship.pos.z);
    const fx = -Math.sin(ship.yaw);
    const fz = -Math.cos(ship.yaw);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.atan2(fz, fx) + Math.PI / 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#84f7ff';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.2, 4.5);
    ctx.lineTo(0, 2.6);
    ctx.lineTo(-4.2, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  const pick = (e: { clientX: number; clientY: number; currentTarget: HTMLCanvasElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    let best: PlanetId | null = null;
    let bd = 14;
    for (const p of PLANETS) {
      const f = FRAMES[p.id];
      const d = Math.hypot(size / 2 + f.center.x * scale - px, size / 2 + f.center.z * scale - py);
      if (d < bd) {
        bd = d;
        best = p.id;
      }
    }
    return best;
  };

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{ width: size, height: size, cursor: 'crosshair' }}
      className="block"
      role="img"
      aria-label={t(ui.hud.minimap)}
      title={t(ui.hud.minimap)}
      onPointerMove={(e) => {
        hover.current = pick(e);
        e.currentTarget.style.cursor = hover.current ? 'pointer' : 'crosshair';
      }}
      onPointerLeave={() => {
        hover.current = null;
      }}
      onClick={(e) => {
        const id = pick(e);
        if (id) void goToPlanet(id);
      }}
    />
  );
}
