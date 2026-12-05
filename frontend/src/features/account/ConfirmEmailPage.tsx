import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';

type VerifyError = { response?: { status?: number; data?: { status?: number; data?: { flows?: { id?: string; is_pending?: boolean }[] } } } };
export function isVerifiedUnauthenticated(error: unknown): boolean {
  const response = (error as VerifyError | null)?.response;
  const flows = response?.data?.data?.flows;
  return response?.status === 401 && response.data?.status === 401 && Array.isArray(flows) && flows.some(flow => flow.id === 'login') && !flows.some(flow => flow.id === 'verify_email' && flow.is_pending);
}
export function ConfirmEmailPage({ confirmationKey, initiallyConfirmed = false }: { confirmationKey: string; initiallyConfirmed?: boolean }) {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const confirm = useMutation({ retry: false, mutationFn: async () => {
    await accountApi.get('/api/v1/auth/browser/v1/config');
    try {
      await accountApi.post('/api/v1/auth/browser/v1/auth/email/verify', { key: confirmationKey });
    } catch (error) {
      if (!isVerifiedUnauthenticated(error)) throw error;
    }
  } });
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{fa ? 'تأیید ایمیل' : 'Confirm your email'}</h1>
    {initiallyConfirmed || confirm.isSuccess ? <p role="status">{fa ? 'ایمیل شما تأیید شد.' : 'Your email has been confirmed.'}</p> : !confirmationKey ? <p role="alert">{fa ? 'پیوند تأیید نامعتبر است یا منقضی شده است.' : 'This confirmation link is invalid or expired.'}</p> : <>
      <p>{fa ? 'برای تأیید ایمیل خود دکمه زیر را انتخاب کنید.' : 'Select the button below to confirm your email.'}</p>
      {confirm.isError && <p role="alert">{fa ? 'تأیید ایمیل انجام نشد. دوباره تلاش کنید.' : 'Email confirmation failed. Please try again.'}</p>}
      <button type="button" disabled={confirm.isPending} onClick={() => confirm.mutate()}>{confirm.isPending ? (fa ? 'در حال تأیید…' : 'Confirming…') : (fa ? 'تأیید ایمیل' : 'Confirm email')}</button>
    </>}
    <p className="mt-4"><a href="/api/v1/site/accounts/login/">{fa ? 'ورود به حساب' : 'Sign in'}</a></p>
  </section>;
}
