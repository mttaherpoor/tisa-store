import { KeyRound, MailCheck } from 'lucide-react';
import { translate } from '../../shared/i18n';
import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';
import { AuthCard, AuthField, AuthNotice, AuthSubmit } from './AuthCard';

export function PasswordResetSentPage() {
  return <AuthCard icon={MailCheck} title={translate('Password reset requested')}
    footer={<a className="font-semibold" href="/accounts/login/">{translate('Back to sign in')}</a>}>
    <AuthNotice>{translate('If this email is registered, a password reset link will be sent.')}</AuthNotice>
  </AuthCard>;
}
export function PasswordResetPage() {
  const [email, setEmail] = useState('');
  const reset = useMutation({ retry: false, mutationFn: async () => {
    await accountApi.get('/api/v1/auth/browser/v1/config');
    return accountApi.post('/api/v1/auth/browser/v1/auth/password/request', { email: email.trim() });
  } });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reset.isPending) reset.mutate();
  }
  if (reset.isSuccess) return <PasswordResetSentPage />;
  return <AuthCard icon={KeyRound} title={translate('Reset your password')}
    description={translate('Enter the email address you used to create your account.')}
    footer={<a className="font-semibold" href="/accounts/login/">{translate('Back to sign in')}</a>}>
    <form onSubmit={submit} className="space-y-4">
      <AuthField label={translate('Email')} name="email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} />
      {reset.isError && <AuthNotice error>{translate('The request failed. Please try again.')}</AuthNotice>}
      <AuthSubmit pending={reset.isPending}>{translate(reset.isPending ? 'Sending…' : 'Send reset link')}</AuthSubmit>
    </form>
  </AuthCard>;
}
