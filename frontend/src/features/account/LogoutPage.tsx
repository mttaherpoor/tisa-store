import { translate } from '../../shared/i18n';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';
import { safeLoginDestination } from './LoginPage';

export function LogoutPage({ onLoggedOut = destination => window.location.assign(destination) }: { onLoggedOut?: (destination: string) => void }) {
  const logout = useMutation({ retry: false, mutationFn: async () => {
    await accountApi.post('/api/v1/auth/logout/');
  }, onSuccess: () => {
    sessionStorage.removeItem('tisa-checkout-key');
    sessionStorage.removeItem('tisa-checkout-order-id');
    onLoggedOut(safeLoginDestination(new URLSearchParams(location.search).get('next'), location.origin));
  } });
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{translate('Sign out', undefined, 'heading')}</h1><p>{translate('Do you want to sign out?')}</p>
    {logout.isError && <p role="alert">{translate('Sign out failed. Please try again.')}</p>}
    <button type="button" disabled={logout.isPending} onClick={() => logout.mutate()}>{logout.isPending ? (translate('Signing out…')) : (translate('Sign out'))}</button>
    <a className="ms-4" href="/accounts/profile/">{translate('Back to account')}</a>
  </section>;
}
