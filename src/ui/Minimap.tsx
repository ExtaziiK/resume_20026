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
    ctx.fillStyle = 'rgba(6,8,12,0.55)';
    ctx.beginPath();
    ctx.arc(c, c, c - 1, 0, Math.PI * 2);
    ctx.fill();

    // faint orbit guides
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1;
    for (const r of ORBITS) {
      ctx.beginPath();
      ctx.arc(c, c, r * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    // central star
    const cg = ctx.createRadialGradient(c, c, 0, c, c, 12 * scale + 3);
    cg.addColorStop(0, 'rgba(255,246,230,1)');
    cg.addColorStop(1, 'rgba(255,230,200,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(c, c, 12 * scale + 3, 0, Math.PI * 2);
    ctx.fill();

    // autopilot route
    const path = nav.path;
    if (path && s.autopilot) {
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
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
    ctx.fillStyle = 'rgba(220,224,232,0.7)';
    ctx.fillRect(X(DOCK.position[0]) - 1.5, Y(DOCK.position[2]) - 1.5, 3, 3);

    // planets
    const dest = destination(s);
    const pulse = 0.5 + 0.5 * Math.sin(now / 260);
    for (const p of PLANETS) {
      const f = FRAMES[p.id];
      const x = X(f.center.x);
      const y = Y(f.center.z);
      const r = Math.max(3, f.R * scale * 1.5);
      if (p.id === dest) {
        ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.5 * pulse})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(x, y, r + 3 + pulse * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (s.focused === p.id || hover.current === p.id || s.active === p.id) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, r + 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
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
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 4;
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
