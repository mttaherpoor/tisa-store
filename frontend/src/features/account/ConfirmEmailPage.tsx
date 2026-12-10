import { translate } from '../../shared/i18n';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';

type VerifyError = { response?: { status?: number; data?: { status?: number; data?: { flows?: { id?: string; is_pending?: boolean }[] } } } };
export function isVerifiedUnauthenticated(error: unknown): boolean {
  const response = (error as VerifyError | null)?.response;
  const flows = response?.data?.data?.flows;
  return response?.status === 401 && response.data?.status === 401 && Array.isArray(flows) && flows.some(flow => flow.id === 'login') && !flows.some(flow => flow.id === 'verify_email' && flow.is_pending);
}
export function ConfirmEmailPage({ confirmationKey, initiallyConfirmed = false }: { confirmationKey: string; initiallyConfirmed?: boolean }) {
  const confirm = useMutation({ retry: false, mutationFn: async () => {
    await accountApi.get('/api/v1/auth/browser/v1/config');
    try {
      await accountApi.post('/api/v1/auth/browser/v1/auth/email/verify', { key: confirmationKey });
    } catch (error) {
      if (!isVerifiedUnauthenticated(error)) throw error;
    }
  } });
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{translate('Confirm your email')}</h1>
    {initiallyConfirmed || confirm.isSuccess ? <p role="status">{translate('Your email has been confirmed.')}</p> : !confirmationKey ? <p role="alert">{translate('This confirmation link is invalid or expired.')}</p> : <>
      <p>{translate('Select the button below to confirm your email.')}</p>
      {confirm.isError && <p role="alert">{translate('Email confirmation failed. Please try again.')}</p>}
      <button type="button" disabled={confirm.isPending} onClick={() => confirm.mutate()}>{confirm.isPending ? (translate('Confirming…')) : (translate('Confirm email'))}</button>
    </>}
    <p className="mt-4"><a href="/accounts/login/">{translate('Sign in', undefined, 'heading')}</a></p>
  </section>;
}
