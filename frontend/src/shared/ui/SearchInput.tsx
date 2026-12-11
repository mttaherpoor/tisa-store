import { Search } from 'lucide-react';
import type { ComponentProps } from 'react';

export function SearchInput(props: ComponentProps<'input'>) {
  return <div className="relative min-w-0 flex-1">
    <Search size={20} aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
    <input
      {...props}
      name="q"
      type="search"
      autoComplete="off"
      className="min-h-12 w-full rounded-xl! border border-slate-300 bg-white py-2 ps-12! pe-4 text-slate-950 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus-visible:outline-sky-300"
    />
  </div>;
}
