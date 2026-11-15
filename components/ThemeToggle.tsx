'use client';

// Ported from the helpdesk project's theme switch.

import { useSyncExternalStore } from 'react';

// Phosphor icons (MIT), matching the reference switch
const SUN_FILL =
  'M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm8,24a64,64,0,1,0,64,64A64.07,64.07,0,0,0,128,64ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z';
const SUN_BOLD =
  'M116,36V20a12,12,0,0,1,24,0V36a12,12,0,0,1-24,0Zm80,92a68,68,0,1,1-68-68A68.07,68.07,0,0,1,196,128Zm-24,0a44,44,0,1,0-44,44A44.05,44.05,0,0,0,172,128ZM51.51,68.49a12,12,0,1,0,17-17l-12-12a12,12,0,0,0-17,17Zm0,119-12,12a12,12,0,0,0,17,17l12-12a12,12,0,1,0-17-17ZM196,72a12,12,0,0,0,8.49-3.51l12-12a12,12,0,0,0-17-17l-12,12A12,12,0,0,0,196,72Zm8.49,115.51a12,12,0,0,0-17,17l12,12a12,12,0,0,0,17-17ZM48,128a12,12,0,0,0-12-12H20a12,12,0,0,0,0,24H36A12,12,0,0,0,48,128Zm80,80a12,12,0,0,0-12,12v16a12,12,0,0,0,24,0V220A12,12,0,0,0,128,208Zm108-92H220a12,12,0,0,0,0,24h16a12,12,0,0,0,0-24Z';
const MOON_FILL =
  'M235.54,150.21a104.84,104.84,0,0,1-37,52.91A104,104,0,0,1,32,120,103.09,103.09,0,0,1,52.88,57.48a104.84,104.84,0,0,1,52.91-37,8,8,0,0,1,10,10,88.08,88.08,0,0,0,109.8,109.8,8,8,0,0,1,10,10Z';

function Icon({ d, size, className }: { d: string; size: number; className: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 256 256" fill="currentColor" className={className} aria-hidden>
      <path d={d} />
    </svg>
  );
}

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
const currentDark = () => {
  const t = document.documentElement.dataset.theme;
  return t === 'dark' || (t !== 'light' && systemDark());
};

/**
 * Off = light, on = dark. Until the person flips it, the theme follows the system and the switch
 * shows whichever the system is using. The knob position comes from CSS (see .theme-switch in
 * globals.css), so it is right on first paint; this component only handles clicks and aria state.
 */
const subscribe = (onChange: () => void) => {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', onChange);
  window.addEventListener('themechange', onChange);
  return () => {
    mq.removeEventListener('change', onChange);
    window.removeEventListener('themechange', onChange);
  };
};

export default function ThemeToggle() {
  // The server can't know the theme; the knob is drawn by CSS, so only aria-checked waits for the client.
  const dark = useSyncExternalStore(subscribe, currentDark, () => false);

  function toggle() {
    const next = currentDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* storage blocked: the choice still applies to this page */
    }
    // The browser's address bar follows the chosen theme, not only the system one.
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', next === 'dark' ? '#121212' : '#fdfdfb'));
    window.dispatchEvent(new Event('themechange'));
  }

  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label={label} title={label} onClick={toggle} className="theme-switch">
      <span className="theme-switch-track-icons">
        <Icon d={SUN_BOLD} size={10} className="is-sun" />
        <Icon d={MOON_FILL} size={10} className="is-moon" />
      </span>
      <span className="theme-switch-thumb">
        <Icon d={SUN_FILL} size={11} className="is-sun" />
        <Icon d={MOON_FILL} size={11} className="is-moon" />
      </span>
    </button>
  );
}
