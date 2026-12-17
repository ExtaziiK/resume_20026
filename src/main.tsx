import '@fontsource-variable/inter';
import '@fontsource-variable/outfit';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);

// Development-only hooks for automated checks (stripped from production builds).
if (import.meta.env.DEV) {
  void Promise.all([import('./state/store'), import('./state/runtime'), import('./systems/director'), import('./systems/frames')]).then(
    ([store, runtime, director, frames]) => {
      (window as unknown as Record<string, unknown>).__km = { ...store, ...runtime, ...director, ...frames };
    },
  );
}
