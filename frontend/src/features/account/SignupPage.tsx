import { MailCheck, UserRoundPlus } from 'lucide-react';
import { translate } from '../../shared/i18n';
import { useId, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';
import { AuthCard, AuthField, AuthNotice, AuthSubmit } from './AuthCard';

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
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [checkConfirmation, setCheckConfirmation] = useState(false);
  const mismatchId = useId();
  const mismatch = checkConfirmation && confirmation !== '' && password !== confirmation;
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
    setCheckConfirmation(true);
    if (password !== confirmation) return;
    if (!signup.isPending) signup.mutate();
  }
  if (signup.isSuccess) return <VerificationSentPage />;
  return <AuthCard icon={UserRoundPlus} title={translate('Create an account')}
    description={translate('Use an email address you can access to verify your account.')}
    footer={<>{translate('Already have an account?')}{' '}<a className="font-semibold" href="/accounts/login/">{translate('Sign in', undefined, 'heading')}</a></>}>
    <form onSubmit={submit} className="space-y-4">
      <AuthField label={translate('Username')} placeholder={translate('Choose a username')} name="username" autoComplete="username" required maxLength={150} value={username} onChange={event => setUsername(event.target.value)} />
      <AuthField label={translate('Email')} placeholder="name@example.com" name="email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} />
      <AuthField label={translate('Password')} placeholder={translate('Enter a password')} name="password" type="password" autoComplete="new-password" required minLength={8}
        hint={translate('Use at least 8 characters. Use English letters, digits or the symbols (@ # $ & _ - . !). Avoid common passwords, all-digit passwords and passwords similar to your account details.')}
        value={password} onChange={event => setPassword(event.target.value)} />
      <AuthField label={translate('Repeat password')} placeholder={translate('Re-enter your password')} name="password_confirmation" type="password" autoComplete="new-password" required
        value={confirmation} onChange={event => setConfirmation(event.target.value)} onBlur={() => setCheckConfirmation(true)}
        aria-invalid={mismatch || undefined} aria-describedby={mismatch ? mismatchId : undefined} />
      {mismatch && <p id={mismatchId} role="alert" className="m-0 text-sm font-medium text-red-800 dark:text-red-200">{translate('Passwords do not match.')}</p>}
      {signup.isError && <AuthNotice error>{signupError(signup.error, translate('Sign up failed. Check your information.'))}</AuthNotice>}
      <AuthSubmit pending={signup.isPending}>{signup.isPending ? translate('Submitting…', undefined, 'registration') : translate('Sign up')}</AuthSubmit>
    </form>
  </AuthCard>;
}

export function VerificationSentPage() {
  return <AuthCard icon={MailCheck} title={translate('Verify your email')}
    footer={<a className="font-semibold" href="/accounts/login/">{translate('Sign in', undefined, 'heading')}</a>}>
    <AuthNotice>{translate('A confirmation link was sent to your email. Check your inbox to activate your account.')}</AuthNotice>
  </AuthCard>;
}
