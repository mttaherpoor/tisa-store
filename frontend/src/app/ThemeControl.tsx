import { translate } from '../shared/i18n';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

type ThemePreference = 'system' | 'light' | 'dark';
const choices = [
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
] as const;

// The document head uses the same key to apply the theme before React loads.
const storageKey = 'tisa-theme';
const systemQuery = '(prefers-color-scheme: dark)';

function readPreference(): ThemePreference {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Theme controls remain usable when browser storage is blocked.
  }
  return 'system';
}

function applyTheme(preference: ThemePreference, systemDark: boolean) {
  const dark = preference === 'dark' || (preference === 'system' && systemDark);
  document.documentElement.dataset.bsTheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#020617' : '#f1f5f9');
}

export function ThemeControl({ persian }: { persian: boolean }) {
  const [preference, setPreference] = useState(readPreference);

  useEffect(() => {
    const scheme = window.matchMedia?.(systemQuery);
    const update = () => applyTheme(preference, scheme?.matches ?? false);
    update();
    scheme?.addEventListener('change', update);
    return () => scheme?.removeEventListener('change', update);
  }, [preference]);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) setPreference(readPreference());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function choose(value: ThemePreference) {
    setPreference(value);
    try {
      if (value === 'system') window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, value);
    } catch {
      // The selected mode still applies to the current page.
    }
  }

  return <div
    role="group"
    aria-label={translate('Theme', persian)}
    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-950/70 p-1 ring-1 ring-slate-700"
  >
    {choices.map(({ value, label, Icon }) => {
      const localizedLabel = translate(label, persian);
      const active = preference === value;
      return <button
        key={value}
        type="button"
        aria-label={localizedLabel}
        aria-pressed={active}
        title={localizedLabel}
        onClick={() => choose(value)}
        className={`grid size-8 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${active
          ? 'bg-sky-300 text-slate-950'
          : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
      >
        <Icon size={16} aria-hidden="true" />
      </button>;
    })}
  </div>;
}
