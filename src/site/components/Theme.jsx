import React, { useEffect, useRef, useState } from 'react';
import { setTheme, useTheme } from '../theme.js';

const ICONS = {
  light: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  dark: 'M20 14.2A8.5 8.5 0 0 1 9.8 4 8.5 8.5 0 1 0 20 14.2Z',
  system: 'M3.5 5h17v11.5h-17zM9 20.5h6M12 16.5v4',
};
const OPTIONS = [['light', 'Light'], ['dark', 'Dark'], ['system', 'System default']];

const ThemeIcon = ({ name }) => (
  <svg className={`theme-${name}`} viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

/** The three choices. `onPick` runs after one is chosen. */
export function ThemeChoices({ onPick }) {
  const theme = useTheme();
  return (
    <div className="theme-choices" role="group" aria-label="Colour theme">
      {OPTIONS.map(([value, label]) => (
        <button type="button" key={value} aria-pressed={theme === value} onClick={() => { setTheme(value); onPick?.(); }}>
          <ThemeIcon name={value} />{label}
        </button>
      ))}
    </div>
  );
}

/** A sun or moon that opens the choices. CSS decides which icon shows, so it
    is right from the first paint. */
export function ThemeButton({ className = '' }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);

  useEffect(() => {
    if (!open) return;
    const away = e => !box.current.contains(e.target) && setOpen(false);
    const key = e => { if (e.key === 'Escape') { setOpen(false); button.current.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  return (
    <div className={`theme ${className}`} ref={box}>
      <button type="button" className="theme-btn" ref={button} aria-expanded={open} aria-label="Change colour theme" onClick={() => setOpen(o => !o)}>
        <ThemeIcon name="light" /><ThemeIcon name="dark" />
      </button>
      {open && <div className="theme-pop"><ThemeChoices onPick={() => { setOpen(false); button.current.focus(); }} /></div>}
    </div>
  );
}
