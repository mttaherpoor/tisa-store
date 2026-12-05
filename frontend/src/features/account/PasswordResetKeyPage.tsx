import { useState, type FormEvent } from 'react';

export function PasswordResetCompletePage() {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="text-3xl font-bold">{fa ? 'رمز عبور تغییر کرد' : 'Password changed'}</h1><p role="status">{fa ? 'اکنون می‌توانید با رمز جدید وارد شوید.' : 'You can now sign in with your new password.'}</p><a href="/api/v1/site/accounts/login/">{fa ? 'ورود به حساب' : 'Sign in'}</a></section>;
}
export function PasswordResetKeyPage({ invalid, error, csrfToken }: { invalid: boolean; error: string; csrfToken: string }) {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const [pending, setPending] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    if (password !== confirmation || pending) { event.preventDefault(); setMismatch(password !== confirmation); return; }
    setMismatch(false);
    setPending(true);
  }
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{fa ? 'رمز عبور جدید' : 'Set a new password'}</h1>
    {invalid ? <><p role="alert">{fa ? 'پیوند بازیابی نامعتبر است یا منقضی شده است.' : 'This reset link is invalid or expired.'}</p><a href="/api/v1/site/accounts/password/reset/">{fa ? 'درخواست پیوند جدید' : 'Request a new link'}</a></> : <form method="post" onSubmit={submit} className="space-y-4">
      <input type="hidden" name="csrfmiddlewaretoken" value={csrfToken} />
      <label className="block">{fa ? 'رمز عبور جدید' : 'New password'}<input name="password1" type="password" autoComplete="new-password" required value={password} onChange={event => setPassword(event.target.value)} className="form-control" /></label>
      <label className="block">{fa ? 'تکرار رمز عبور' : 'Repeat password'}<input name="password2" type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} className="form-control" /></label>
      {(error || mismatch) && <p role="alert">{mismatch ? (fa ? 'رمز عبور و تکرار آن یکسان نیستند.' : 'Passwords do not match.') : error}</p>}
      <button type="submit" disabled={pending}>{pending ? (fa ? 'در حال ذخیره…' : 'Saving…') : (fa ? 'ذخیره رمز' : 'Save password')}</button>
    </form>}
  </section>;
}
