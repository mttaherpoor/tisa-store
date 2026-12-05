import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';
import { safeLoginDestination } from './LoginPage';

export function LogoutPage({ onLoggedOut = destination => window.location.assign(destination) }: { onLoggedOut?: (destination: string) => void }) {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const logout = useMutation({ retry: false, mutationFn: async () => {
    await accountApi.get('/api/v1/auth/browser/v1/config');
    try {
      await accountApi.delete('/api/v1/auth/browser/v1/auth/session');
    } catch (error) {
      const response = (error as { response?: { status?: number; data?: { status?: number; meta?: { is_authenticated?: boolean } } } } | null)?.response;
      if (response?.status !== 401 || response.data?.status !== 401 || response.data?.meta?.is_authenticated !== false) throw error;
    }
  }, onSuccess: () => {
    sessionStorage.removeItem('tisa-checkout-key');
    sessionStorage.removeItem('tisa-checkout-order-id');
    onLoggedOut(safeLoginDestination(new URLSearchParams(location.search).get('next'), location.origin));
  } });
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{fa ? 'خروج از حساب' : 'Sign out'}</h1><p>{fa ? 'آیا می‌خواهید از حساب خارج شوید؟' : 'Do you want to sign out?'}</p>
    {logout.isError && <p role="alert">{fa ? 'خروج انجام نشد. دوباره تلاش کنید.' : 'Sign out failed. Please try again.'}</p>}
    <button type="button" disabled={logout.isPending} onClick={() => logout.mutate()}>{logout.isPending ? (fa ? 'در حال خروج…' : 'Signing out…') : (fa ? 'خروج' : 'Sign out')}</button>
    <a className="ms-4" href="/api/v1/site/accounts/profile/">{fa ? 'بازگشت به حساب' : 'Back to account'}</a>
  </section>;
}
