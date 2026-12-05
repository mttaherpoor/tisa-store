import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';

export function safeLoginDestination(next: string | null, origin: string): string {
  const fallback = '/api/v1/site/';
  if (!next) return fallback;
  try {
    const url = new URL(next, origin);
    if (url.origin !== origin || !['http:', 'https:'].includes(url.protocol)) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function LoginPage({ onAuthenticated = destination => window.location.assign(destination) }: { onAuthenticated?: (destination: string) => void }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const loginRequest = useMutation({ retry: false, mutationFn: async () => {
    await accountApi.get('/api/v1/auth/browser/v1/config');
    const identifier = login.trim();
    return accountApi.post('/api/v1/auth/browser/v1/auth/login', { ...(identifier.includes('@') ? { email: identifier } : { username: identifier }), password });
  }, onSuccess: () => onAuthenticated(safeLoginDestination(new URLSearchParams(location.search).get('next'), location.origin)) });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!loginRequest.isPending) loginRequest.mutate();
  }
  return <section className="mx-auto max-w-lg px-4 py-12">
    <h1 className="mb-6 text-3xl font-bold">{fa ? 'ورود به حساب' : 'Sign in'}</h1>
    <form onSubmit={submit} className="space-y-4">
      <label className="block">{fa ? 'ایمیل یا نام کاربری' : 'Email or username'}<input className="form-control" name="login" autoComplete="username" required value={login} onChange={event => setLogin(event.target.value)} /></label>
      <label className="block">{fa ? 'رمز عبور' : 'Password'}<input className="form-control" name="password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
      {loginRequest.isError && <p role="alert">{fa ? 'ورود انجام نشد. اطلاعات حساب و تأیید ایمیل را بررسی کنید.' : 'Sign in failed. Check your credentials and email verification.'}</p>}
      <button type="submit" disabled={loginRequest.isPending}>{loginRequest.isPending ? (fa ? 'در حال ورود…' : 'Signing in…') : (fa ? 'ورود' : 'Sign in')}</button>
    </form>
    <p className="mt-4"><a href="/api/v1/site/accounts/signup/">{fa ? 'ساخت حساب' : 'Create an account'}</a></p>
    <p><a href="/api/v1/site/accounts/password/reset/">{fa ? 'رمز عبور را فراموش کرده‌اید؟' : 'Forgot your password?'}</a></p>
  </section>;
}
