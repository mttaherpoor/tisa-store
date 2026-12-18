import { useMutation } from '@tanstack/react-query';
import { LoaderCircle, LogOut } from 'lucide-react';
import { accountApi } from '../../shared/api/account-api';
import { translate } from '../../shared/i18n';
import { AuthNotice } from './AuthCard';
import { safeLoginDestination } from './LoginPage';

function LogoutIllustration() {
  return <div aria-hidden="true" className="relative grid h-32 place-items-center overflow-hidden bg-linear-to-b from-blue-50 to-transparent dark:from-blue-950">
    <svg viewBox="0 0 448 128" preserveAspectRatio="none" className="absolute inset-0 size-full text-blue-200/75 dark:text-blue-800/60" fill="none" stroke="currentColor">
      {Array.from({ length: 10 }, (_, i) => <g key={i}>
        <path transform={`translate(${-i * 11} ${-i * 2})`} d="M170 -10C170 48 94 13 83 63S19 80 -10 129" />
        <path transform={`translate(${i * 11} ${-i * 3})`} d="M282 -10C321 15 287 63 361 58S404 112 462 121" />
      </g>)}
    </svg>
    <div className="relative mt-4 grid size-16 place-items-center rounded-full bg-blue-800 text-white shadow-md ring-8 ring-blue-100 dark:bg-sky-300 dark:text-slate-950 dark:ring-sky-900">
      <LogOut size={30} strokeWidth={1.8} className="rtl:-scale-x-100" />
    </div>
  </div>;
}

export function LogoutPage({ onLoggedOut = destination => window.location.assign(destination) }: { onLoggedOut?: (destination: string) => void }) {
  const logout = useMutation({
    retry: false,
    mutationFn: () => accountApi.post('/api/v1/auth/logout/'),
    onSuccess: () => {
      sessionStorage.removeItem('tisa-checkout-key');
      sessionStorage.removeItem('tisa-checkout-order-id');
      onLoggedOut(safeLoginDestination(new URLSearchParams(location.search).get('next'), location.origin));
    },
  });

  return <section aria-labelledby="logout-title" className="grid min-h-[55svh] place-items-center px-4 py-10 sm:py-16">
    <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <LogoutIllustration />
      <div className="px-5 pb-7 sm:px-8 sm:pb-8">
        <h1 id="logout-title" className="mb-3 text-2xl font-bold text-slate-950 dark:text-white">{translate('Sign out', undefined, 'heading')}</h1>
        <p className="m-0 text-sm leading-7 text-slate-600 dark:text-slate-300">{translate('Do you want to sign out?')}</p>
        {logout.isError && <div className="mt-4"><AuthNotice error>{translate('Sign out failed. Please try again.')}</AuthNotice></div>}
        <div className="mt-7 grid gap-3 min-[380px]:grid-cols-2">
          <button type="button" className="site-button site-button-primary min-h-12 rounded-xl font-semibold" disabled={logout.isPending} aria-busy={logout.isPending} onClick={() => logout.mutate()}>
            {logout.isPending && <LoaderCircle aria-hidden="true" size={18} className="motion-safe:animate-spin" />}
            {translate(logout.isPending ? 'Signing out…' : 'Sign out')}
          </button>
          <a className="site-button min-h-12 rounded-xl border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800" href="/accounts/profile/">{translate('Back to account')}</a>
        </div>
      </div>
    </div>
  </section>;
}
