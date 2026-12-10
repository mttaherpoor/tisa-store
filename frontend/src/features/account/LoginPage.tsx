import { translate } from '../../shared/i18n';
import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';

export function safeLoginDestination(next: string | null, origin: string): string {
  const fallback = '/';
  if (!next) return fallback;
  try {
    const url = new URL(next, origin);
    if (url.origin !== origin || !['http:', 'https:'].includes(url.protocol) || url.pathname.startsWith('//')) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function LoginPage({ onAuthenticated = destination => window.location.assign(destination) }: { onAuthenticated?: (destination: string) => void }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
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
    <h1 className="mb-6 text-3xl font-bold">{translate('Sign in', undefined, 'heading')}</h1>
    <form onSubmit={submit} className="space-y-4">
      <label className="block">{translate('Email or username')}<input className="form-control" name="login" autoComplete="username" required value={login} onChange={event => setLogin(event.target.value)} /></label>
      <label className="block">{translate('Password')}<input className="form-control" name="password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
      {loginRequest.isError && <p role="alert">{translate('Sign in failed. Check your credentials and email verification.')}</p>}
      <button type="submit" disabled={loginRequest.isPending}>{loginRequest.isPending ? (translate('Signing in…')) : (translate('Sign in'))}</button>
    </form>
    <p className="mt-4"><a href="/accounts/signup/">{translate('Create an account')}</a></p>
    <p><a href="/accounts/password/reset/">{translate('Forgot your password?')}</a></p>
  </section>;
}
