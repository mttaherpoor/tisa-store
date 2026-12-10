import { CircleCheck, KeyRound } from 'lucide-react';
import { translate } from '../../shared/i18n';
import { useState, type FormEvent } from 'react';
import { AuthCard, AuthField, AuthNotice, AuthSubmit } from './AuthCard';

export function PasswordResetCompletePage() {
  return <AuthCard icon={CircleCheck} title={translate('Password changed')}
    footer={<a className="font-semibold" href="/accounts/login/">{translate('Sign in', undefined, 'heading')}</a>}>
    <AuthNotice>{translate('You can now sign in with your new password.')}</AuthNotice>
  </AuthCard>;
}
export function PasswordResetKeyPage({ invalid, error, csrfToken }: { invalid: boolean; error: string; csrfToken: string }) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const [pending, setPending] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    if (password !== confirmation || pending) { event.preventDefault(); setMismatch(password !== confirmation); return; }
    setMismatch(false);
    setPending(true);
  }
  return <AuthCard icon={KeyRound} title={translate('Set a new password')} footer={
    <a className="font-semibold" href={invalid ? '/accounts/password/reset/' : '/accounts/login/'}>{translate(invalid ? 'Request a new link' : 'Back to sign in')}</a>
  }>
    {invalid ? <AuthNotice error>{translate('This reset link is invalid or expired.')}</AuthNotice> : <form method="post" onSubmit={submit} className="space-y-4">
      <input type="hidden" name="csrfmiddlewaretoken" value={csrfToken} />
      <AuthField label={translate('New password')} name="password1" type="password" autoComplete="new-password" required value={password} onChange={event => setPassword(event.target.value)} />
      <AuthField label={translate('Repeat password')} name="password2" type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} />
      {(error || mismatch) && <AuthNotice error>{mismatch ? translate('Passwords do not match.') : error}</AuthNotice>}
      <AuthSubmit pending={pending}>{translate(pending ? 'Saving…' : 'Save password')}</AuthSubmit>
    </form>}
  </AuthCard>;
}
