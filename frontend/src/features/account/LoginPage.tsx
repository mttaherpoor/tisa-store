import { LogIn } from 'lucide-react';
import { translate } from '../../shared/i18n';
import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';
import { AuthCard, AuthField, AuthNotice, AuthSubmit } from './AuthCard';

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
  return <AuthCard icon={LogIn} title={translate('Sign in', undefined, 'heading')}
    description={translate('Sign in to access your courses and orders.')}
    footer={<>{translate('Don’t have an account?')}{' '}<a className="font-semibold" href="/accounts/signup/">{translate('Create an account')}</a></>}>
    <form onSubmit={submit} className="space-y-4">
      <AuthField label={translate('Email or username')} placeholder={translate('Enter your email or username')} name="login" autoComplete="username" required value={login} onChange={event => setLogin(event.target.value)} />
      <AuthField label={translate('Password')} placeholder={translate('Enter your password')} name="password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
      <a className="inline-block text-sm font-medium" href="/accounts/password/reset/">{translate('Forgot your password?')}</a>
      {loginRequest.isError && <AuthNotice error>{translate('Sign in failed. Check your credentials and email verification.')}</AuthNotice>}
      <AuthSubmit pending={loginRequest.isPending}>{translate(loginRequest.isPending ? 'Signing in…' : 'Sign in')}</AuthSubmit>
    </form>
  </AuthCard>;
}
