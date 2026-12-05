import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';

export function PasswordResetSentPage() {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{fa ? 'درخواست بازیابی رمز' : 'Password reset requested'}</h1><p role="status">{fa ? 'اگر این ایمیل در سامانه ثبت شده باشد، پیوند بازیابی برای آن ارسال می‌شود.' : 'If this email is registered, a password reset link will be sent.'}</p><p className="mt-4"><a href="/api/v1/site/accounts/login/">{fa ? 'بازگشت به ورود' : 'Back to sign in'}</a></p></section>;
}
export function PasswordResetPage() {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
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
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{fa ? 'بازیابی رمز عبور' : 'Reset your password'}</h1>
    <form onSubmit={submit} className="space-y-4"><label className="block">{fa ? 'ایمیل' : 'Email'}<input name="email" type="email" required autoComplete="email" className="form-control" value={email} onChange={event => setEmail(event.target.value)} /></label>
      {reset.isError && <p role="alert">{fa ? 'درخواست ارسال نشد. دوباره تلاش کنید.' : 'The request failed. Please try again.'}</p>}
      <button type="submit" disabled={reset.isPending}>{reset.isPending ? (fa ? 'در حال ارسال…' : 'Sending…') : (fa ? 'ارسال پیوند بازیابی' : 'Send reset link')}</button>
    </form><p className="mt-4"><a href="/api/v1/site/accounts/login/">{fa ? 'بازگشت به ورود' : 'Back to sign in'}</a></p>
  </section>;
}
