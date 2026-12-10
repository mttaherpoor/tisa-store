import { translate } from '../../shared/i18n';
import { useState, type FormEvent } from 'react';

export function PasswordResetCompletePage() {
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="text-3xl font-bold">{translate('Password changed')}</h1><p role="status">{translate('You can now sign in with your new password.')}</p><a href="/accounts/login/">{translate('Sign in', undefined, 'heading')}</a></section>;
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
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{translate('Set a new password')}</h1>
    {invalid ? <><p role="alert">{translate('This reset link is invalid or expired.')}</p><a href="/accounts/password/reset/">{translate('Request a new link')}</a></> : <form method="post" onSubmit={submit} className="space-y-4">
      <input type="hidden" name="csrfmiddlewaretoken" value={csrfToken} />
      <label className="block">{translate('New password')}<input name="password1" type="password" autoComplete="new-password" required value={password} onChange={event => setPassword(event.target.value)} className="form-control" /></label>
      <label className="block">{translate('Repeat password')}<input name="password2" type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} className="form-control" /></label>
      {(error || mismatch) && <p role="alert">{mismatch ? (translate('Passwords do not match.')) : error}</p>}
      <button type="submit" disabled={pending}>{pending ? (translate('Saving…')) : (translate('Save password'))}</button>
    </form>}
  </section>;
}
