import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { translate } from '../shared/i18n';

type Theme = 'light' | 'dark';

// The document head uses the same key to apply the theme before React loads.
const storageKey = 'tisa-theme';

function readTheme(): Theme {
  try {
    return window.localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function ThemeControl() {
  const [theme, setTheme] = useState(readTheme);
  const dark = theme === 'dark';
  const label = translate(dark ? 'Switch to light mode' : 'Switch to dark mode');
  const Icon = dark ? Sun : Moon;

  useEffect(() => {
    document.documentElement.dataset.bsTheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#020617' : '#f1f5f9');
  }, [theme, dark]);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) setTheme(readTheme());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function toggle() {
    const next = dark ? 'light' : 'dark';
    setTheme(next);
    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // The selected mode still applies to the current page.
    }
  }

  return <button
    type="button"
    aria-label={label}
    title={label}
    onClick={toggle}
    className="grid size-11 shrink-0 place-items-center rounded-full! border! border-slate-200! bg-slate-50! text-slate-700! transition-colors hover:border-slate-300! hover:bg-slate-100! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700! dark:bg-slate-800! dark:text-amber-200! dark:hover:bg-slate-700! dark:focus-visible:outline-sky-300"
  >
    <Icon size={20} aria-hidden="true" />
  </button>;
}
