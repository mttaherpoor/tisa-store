import { Eye, EyeOff, type LucideIcon } from 'lucide-react';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { translate } from '../../shared/i18n';

export function AuthCard({ title, description, icon: Icon, children, footer }: {
  title: string; description?: string; icon: LucideIcon; children: ReactNode; footer?: ReactNode;
}) {
  return <section className="bg-linear-to-b from-slate-100 to-blue-50 px-4 py-8 sm:py-14 dark:from-slate-950 dark:to-slate-900">
    <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="p-6 sm:p-8">
        <div className="mb-4! grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-800 dark:bg-slate-800 dark:text-sky-300"><Icon size={24} aria-hidden="true" /></div>
        <h1 className="mb-2 text-3xl! leading-tight font-bold! text-slate-950 dark:text-slate-50">{title}</h1>
        {description && <p className="mb-0 text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p>}
        <div className="mt-6">{children}</div>
      </div>
      {footer && <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 text-center text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-300">{footer}</div>}
    </div>
  </section>;
}

export function AuthField({ label, hint, type, ...props }: Omit<ComponentProps<'input'>, 'id' | 'className'> & { label: string; hint?: string }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const secret = type === 'password';
  const Icon = visible ? EyeOff : Eye;
  const toggleLabel = translate(visible ? 'Hide password' : 'Show password');
  return <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200">{label}</label>
    <div className="relative">
      <input {...props} id={id} aria-describedby={hint ? [`${id}-hint`, props['aria-describedby']].filter(Boolean).join(' ') : props['aria-describedby']}
        type={secret && visible ? 'text' : type} className={`min-h-12 w-full rounded-xl! border border-slate-300 bg-slate-50 ps-3.5 text-slate-950 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-50 dark:placeholder:text-slate-400 dark:focus-visible:outline-sky-300 ${secret ? 'pe-12' : 'pe-3.5'}`} />
      {secret && <button type="button" aria-label={toggleLabel} title={toggleLabel} onClick={() => setVisible(value => !value)}
        className="site-button absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg border-0! bg-transparent! p-0! text-slate-600! [inset-inline-end:0] hover:text-blue-800! dark:text-slate-300! dark:hover:text-sky-300!">
        <Icon size={19} aria-hidden="true" />
      </button>}
    </div>
    {hint && <p id={`${id}-hint`} className="mb-0 mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{hint}</p>}
  </div>;
}

export function AuthNotice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p role={error ? 'alert' : 'status'} className={`m-0 rounded-xl border px-4 py-3 text-sm leading-6 ${error
    ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200'
    : 'border-blue-200 bg-blue-50 text-blue-950 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'}`}>{children}</p>;
}

export function AuthSubmit({ children, pending }: { children: ReactNode; pending: boolean }) {
  return <button type="submit" disabled={pending} className="site-button min-h-12 w-full rounded-xl! border-0! bg-blue-800! px-4 font-semibold! text-white! hover:bg-blue-900! disabled:opacity-70 dark:bg-sky-300! dark:text-slate-950! dark:hover:bg-sky-200!">{children}</button>;
}
