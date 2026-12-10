import { translate } from '../../shared/i18n';
import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';

export function PasswordResetSentPage() {
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{translate('Password reset requested')}</h1><p role="status">{translate('If this email is registered, a password reset link will be sent.')}</p><p className="mt-4"><a href="/accounts/login/">{translate('Back to sign in')}</a></p></section>;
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
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{translate('Reset your password')}</h1>
    <form onSubmit={submit} className="space-y-4"><label className="block">{translate('Email')}<input name="email" type="email" required autoComplete="email" className="form-control" value={email} onChange={event => setEmail(event.target.value)} /></label>
      {reset.isError && <p role="alert">{translate('The request failed. Please try again.')}</p>}
      <button type="submit" disabled={reset.isPending}>{reset.isPending ? (translate('Sending…')) : (translate('Send reset link'))}</button>
    </form><p className="mt-4"><a href="/accounts/login/">{translate('Back to sign in')}</a></p>
  </section>;
}
