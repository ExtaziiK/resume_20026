import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { PLANET_BY_ID } from '../data/planets';
import { ui } from '../data/ui';
import { openClassic, useStore } from '../state/store';
import { useLang, useT } from './hooks';

export function Toast() {
  const toast = useStore((s) => s.toast);
  if (!toast) return null;
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 top-[76px] z-[70] flex justify-center px-3 md:top-[86px]" role="status" aria-live="polite">
      <div key={toast.id} className="glass-strong rise rounded-full px-4 py-2 text-sm font-medium text-white">
        {toast.text}
      </div>
    </div>
  );
}

export function SkipLink() {
  const t = useT();
  return (
    <a
      href="#resume"
      className="sr-only-focusable fixed left-3 top-3 z-[80] rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#0b0f33]"
      onClick={(e) => {
        e.preventDefault();
        openClassic();
      }}
    >
      {t(ui.skipLink)}
    </a>
  );
}

/** Screen-reader announcements for scripted transitions. */
export function Announcer() {
  const lang = useLang();
  const phase = useStore((s) => s.phase);
  const active = useStore((s) => s.active);
  const [msg, setMsg] = useState('');
  const prev = useRef(phase);
  useEffect(() => {
    if (prev.current === phase) return;
    prev.current = phase;
    const name = active ? PLANET_BY_ID[active].name[lang] : '';
    if (phase === 'landed') setMsg(`${ui.hud.landed[lang]} ${name}.`);
    else if (phase === 'flying') setMsg(ui.hud.deepSpace[lang]);
    else if (phase === 'landing') setMsg(`${ui.hud.landing[lang]} ${name}…`);
  }, [phase, active, lang]);
  return (
    <div className="sr-only" aria-live="polite">
      {msg}
    </div>
  );
}

export class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error('3D scene failed:', error);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
