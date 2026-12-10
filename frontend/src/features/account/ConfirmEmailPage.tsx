import { MailCheck } from 'lucide-react';
import { translate } from '../../shared/i18n';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';
import { AuthCard, AuthNotice, AuthSubmit } from './AuthCard';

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
  return <AuthCard icon={MailCheck} title={translate('Confirm your email')}
    footer={<a className="font-semibold" href="/accounts/login/">{translate('Sign in', undefined, 'heading')}</a>}>
    {initiallyConfirmed || confirm.isSuccess ? <AuthNotice>{translate('Your email has been confirmed.')}</AuthNotice>
      : !confirmationKey ? <AuthNotice error>{translate('This confirmation link is invalid or expired.')}</AuthNotice>
        : <form className="space-y-4" onSubmit={event => {
          event.preventDefault();
          if (!confirm.isPending) confirm.mutate();
        }}>
          <p className="text-sm">{translate('Select the button below to confirm your email.')}</p>
          {confirm.isError && <AuthNotice error>{translate('Email confirmation failed. Please try again.')}</AuthNotice>}
          <AuthSubmit pending={confirm.isPending}>{translate(confirm.isPending ? 'Confirming…' : 'Confirm email')}</AuthSubmit>
        </form>}
  </AuthCard>;
}
