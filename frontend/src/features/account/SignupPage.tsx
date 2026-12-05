import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';

type HeadlessError = { response?: { status?: number; data?: { data?: { flows?: { id?: string; is_pending?: boolean }[] }; errors?: { message?: string }[] } } };
export function isVerificationPending(error: unknown): boolean {
  const response = (error as HeadlessError | null)?.response;
  return response?.status === 401 && response.data?.data?.flows?.some(flow => flow.id === 'verify_email' && flow.is_pending === true) === true;
}
function signupError(error: unknown, fallback: string): string {
  const message = (error as HeadlessError | null)?.response?.data?.errors?.find(item => typeof item.message === 'string')?.message;
  return message || fallback;
}
export function SignupPage() {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signup = useMutation({ retry: false, mutationFn: async () => {
    await accountApi.get('/api/v1/auth/browser/v1/config');
    try {
      await accountApi.post('/api/v1/auth/browser/v1/auth/signup', { username: username.trim(), email: email.trim(), password });
    } catch (error) {
      if (!isVerificationPending(error)) throw error;
    }
  } });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!signup.isPending) signup.mutate();
  }
  if (signup.isSuccess) return <VerificationSentPage />;
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{fa ? 'ساخت حساب' : 'Create an account'}</h1>
    <form onSubmit={submit} className="space-y-4">
      <label className="block">{fa ? 'نام کاربری' : 'Username'}<input name="username" className="form-control" autoComplete="username" required maxLength={150} value={username} onChange={event => setUsername(event.target.value)} /></label>
      <label className="block">{fa ? 'ایمیل' : 'Email'}<input name="email" type="email" className="form-control" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label className="block">{fa ? 'رمز عبور' : 'Password'}<input name="password" type="password" className="form-control" autoComplete="new-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
      {signup.isError && <p role="alert">{signupError(signup.error, fa ? 'ثبت‌نام انجام نشد. اطلاعات را بررسی کنید.' : 'Sign up failed. Check your information.')}</p>}
      <button type="submit" disabled={signup.isPending}>{signup.isPending ? (fa ? 'در حال ثبت…' : 'Submitting…') : (fa ? 'ثبت‌نام' : 'Sign up')}</button>
    </form><p className="mt-4"><a href="/api/v1/site/accounts/login/">{fa ? 'ورود به حساب' : 'Sign in'}</a></p>
  </section>;
}

export function VerificationSentPage() {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="text-3xl font-bold">{fa ? 'تأیید ایمیل' : 'Verify your email'}</h1><p role="status">{fa ? 'پیوند تأیید به ایمیل شما ارسال شد. برای فعال‌سازی حساب، ایمیل را بررسی کنید.' : 'A confirmation link was sent to your email. Check your inbox to activate your account.'}</p><a href="/api/v1/site/accounts/login/">{fa ? 'ورود به حساب' : 'Sign in'}</a></section>;
}
