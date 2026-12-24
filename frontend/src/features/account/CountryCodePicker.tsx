import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js/min';

const displayNames = new Intl.DisplayNames(['fa'], { type: 'region' });
const englishNames = new Intl.DisplayNames(['en'], { type: 'region' });
const preferred: CountryCode[] = ['IR', 'AF', 'TR', 'IQ', 'PK'];
const countries = getCountries().map(id => ({
  id, name: displayNames.of(id) || id, english: englishNames.of(id) || id,
  code: '+' + getCountryCallingCode(id),
})).sort((a, b) => {
  const aIndex = preferred.indexOf(a.id), bIndex = preferred.indexOf(b.id);
  if (aIndex !== -1 || bIndex !== -1) return (aIndex === -1 ? 999 : aIndex) - (bIndex === -1 ? 999 : bIndex);
  return a.name.localeCompare(b.name, 'fa');
});
const toDigits = (value: string) => value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15));
const flag = (id: CountryCode) => `/static/home/flags/${id === 'AC' ? 'sh-ac' : id === 'TA' ? 'sh-ta' : id.toLowerCase()}.svg`;

export function CountryCodePicker({ value, onChange, disabled }: { value: string; onChange: (value: string) => void; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CountryCode | null>('IR');
  const query = toDigits(search).trim().toLocaleLowerCase();
  const filtered = countries.filter(country => `${country.name} ${country.english} ${country.id} ${country.code}`.toLocaleLowerCase().includes(query));
  return <div onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
    <label htmlFor="country-code" className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200">کد کشور</label>
    <div className="flex min-h-12 items-center rounded-xl border border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-950" dir="ltr">
      <button type="button" aria-label="انتخاب کشور" aria-expanded={open} aria-controls="country-list" disabled={disabled}
        className="country-picker-button flex h-12 shrink-0 items-center gap-1 px-2 text-slate-700 dark:text-slate-200" onClick={() => { setOpen(!open); setSearch(''); }}>
        {selected ? <img src={flag(selected)} alt="" className="h-4 w-6 object-cover" /> : <span aria-hidden="true">🌐</span>}<ChevronDown size={16} aria-hidden="true" />
      </button>
      <input id="country-code" name="countryCode" type="tel" dir="ltr" autoComplete="tel-country-code" required maxLength={5} readOnly={disabled}
        className="min-w-0 shrink-0 bg-transparent pe-2 text-slate-950 outline-blue-600 dark:text-slate-50" style={{ width: `calc(${Math.max(value.length, 3)}ch + 0.75rem)` }} value={value}
        onChange={event => { const next = toDigits(event.target.value); setSelected(countries.find(country => country.code === next)?.id || null); onChange(next); }} />
    </div>
    {open && <div id="country-list" className="absolute inset-x-0 top-full z-50 mt-2 rounded-xl border border-slate-300 bg-white p-2 shadow-xl dark:border-slate-600 dark:bg-slate-900">
      <input aria-label="جستجوی کشور" autoFocus placeholder="جستجوی کشور یا پیش‌شماره..." value={search} onChange={event => setSearch(event.target.value)}
        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-950 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-50" />
      <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700">
        {filtered.map(country => <button key={country.id} type="button" className="country-picker-button flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2 text-start text-slate-800 last:border-b-0 hover:bg-slate-100 focus-visible:bg-slate-100 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus-visible:bg-slate-800"
          onClick={() => { setSelected(country.id); onChange(country.code); setOpen(false); }}>
          <img src={flag(country.id)} alt="" className="h-4 w-6 object-cover" /><span className="flex-1">{country.name}</span><span dir="ltr">{country.code}</span>
        </button>)}
        {!filtered.length && <p className="p-2 text-sm">کشوری پیدا نشد؛ می‌توانید کد را دستی وارد کنید.</p>}
      </div>
    </div>}
  </div>;
}
