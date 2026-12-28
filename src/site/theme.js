/* Light, dark or "system" (follow the device).

   A few lines in index.html apply the saved theme before the first paint, so
   the wrong one never flashes. This module takes over from there: it changes
   the theme, remembers the choice and keeps every control in step. The colours
   themselves live in styles/tokens.css. */
import { useSyncExternalStore } from 'react';

const KEY = 'theme';
const BAR = { light: '#241333', dark: '#171020' }; // the phone's browser bar
const listeners = new Set();
const device = () => matchMedia('(prefers-color-scheme: dark)');

function read() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* storage switched off: follow the device */ }
  return 'system';
}

let choice = typeof document === 'undefined' ? 'system' : read();

function paint() {
  const theme = choice === 'system' ? (device().matches ? 'dark' : 'light') : choice;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', BAR[theme]);
}

/** Cross-fade where the browser can; otherwise simply change. */
function apply() {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !document.startViewTransition || document.visibilityState !== 'visible') paint();
  else {
    root.classList.add('theme-fade');
    const fade = document.startViewTransition(paint);
    fade.ready.catch(() => {});
    setTimeout(paint, 300); // a slow phone must not wait for the effect
    fade.finished.catch(() => {}).finally(() => root.classList.remove('theme-fade'));
  }
  listeners.forEach(tell => tell());
}

export function setTheme(next) {
  choice = next;
  try {
    if (next === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, next);
  } catch { /* the choice still holds for this page */ }
  apply();
}

/** Keep up with the device, with other tabs and with the Back button. */
export function watchTheme() {
  device().addEventListener('change', () => choice === 'system' && apply());
  const refresh = () => { const now = read(); if (now !== choice) { choice = now; apply(); } };
  addEventListener('storage', e => (e.key === KEY || e.key === null) && refresh());
  addEventListener('pageshow', e => e.persisted && refresh());
}

const subscribe = tell => { listeners.add(tell); return () => listeners.delete(tell); };
export const useTheme = () => useSyncExternalStore(subscribe, () => choice, () => 'system');
