import { notify } from '../../shared/notifications';
import { translate } from '../../shared/i18n';
import { LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { accountApi } from '../../shared/api/account-api';
import { AuthCard, AuthField, AuthNotice, AuthSubmit } from './AuthCard';
import { CountryCodePicker } from './CountryCodePicker';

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


const CODE_LENGTH = 6;

function digits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15));
}

function ConnectionGuide({ link }: { link: string }) {
  const [notice, setNotice] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice('');
      notify.success(translate('Link copied.'));
    } catch {
      setNotice('برای کپی، روی دکمهٔ باز کردن ربات نگه دارید و کپی لینک را بزنید.');
    }
  }
  return <section className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm leading-7 dark:bg-slate-800">
    <h2 className="text-base! font-bold!">راهنمای اتصال به تلگرام</h2>
    <p>ربات را باز کنید، «شروع» (Start) را بزنید و شمارهٔ خودتان را با دکمهٔ ربات بفرستید. بعد از تأیید به همین صفحه برگردید.</p>
    <div className="flex flex-wrap gap-2">
      <a className="site-button site-button-primary" href={link} target="_blank" rel="noopener noreferrer">باز کردن ربات</a>
      <button type="button" className="site-button" onClick={copy}>کپی لینک</button>
    </div>
    {notice && <p role="status">{notice}</p>}
  </section>;
}

export function LoginPage({ onAuthenticated = destination => window.location.assign(destination) }: { onAuthenticated?: (destination: string) => void }) {
  const [mobile, setMobile] = useState('');
  const [countryCode, setCountryCode] = useState('+98');
  const internationalMobile = mobile.trim().startsWith('+') || mobile.trim().startsWith('00')
    ? mobile : countryCode === '+98' && mobile.startsWith('0') ? mobile : countryCode + mobile;
  const [link, setLink] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const request = useMutation({
    retry: false,
    mutationFn: (step: 'link' | 'code' | { code: string }) => {
      const action = typeof step === 'object' ? 'verify' : step;
      return accountApi.post(
        '/api/v1/auth/telegram/' + (action === 'link' ? '' : action + '/'),
        typeof step === 'object' ? { mobile: internationalMobile, code: step.code } : { mobile: internationalMobile },
      );
    },
    onSuccess: ({ data }, step) => {
      if (step === 'link') setLink(data.link);
      if (step === 'code') { setSent(true); setCode(''); }
      if (typeof step === 'object') onAuthenticated(safeLoginDestination(new URLSearchParams(location.search).get('next'), location.origin));
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.isPending || (sent && code.length !== CODE_LENGTH)) return;
    request.mutate(sent ? { code } : link ? 'code' : 'link');
  }
  function changeCode(value: string) {
    const next = digits(value).replace(/[^0-9]/g, '');
    if (request.isPending || next === code) return;
    if (request.isError) request.reset();
    setCode(next);
    if (next.length === CODE_LENGTH) request.mutate({ code: next });
  }
  function reset(value: string) {
    request.reset();
    setMobile(digits(value));
    setLink('');
    setSent(false);
    setCode('');
  }
  const error = (request.error as { response?: { data?: { detail?: string } } } | null)?.response?.data?.detail;
  return <div dir="rtl"><AuthCard icon={LogIn} title="ورود با تلگرام"
    description={sent ? 'کد شش‌رقمی را وارد کنید. کد تا دو دقیقه معتبر است.' : 'برای ورود یا ساخت حساب، از شماره موبایل متصل به تلگرام استفاده کنید.'}>
    <form onSubmit={submit} className="space-y-4">
      <div className="relative grid grid-cols-[minmax(0,1fr)_max-content] items-start gap-2">
      <AuthField label="شماره موبایل" name="mobile" type="tel" dir="ltr" autoComplete="tel" placeholder={countryCode === '+98' ? '9123456789' : 'شماره موبایل'}
        required maxLength={40} readOnly={sent || request.isPending} value={mobile} onChange={event => reset(event.target.value)} />
      <CountryCodePicker value={countryCode} disabled={sent || request.isPending}
        onChange={value => { setCountryCode(value); reset(mobile); }} />
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300">کشور خود را انتخاب کنید و شماره را وارد کنید. شمارهٔ ایران را می‌توانید با صفر یا بدون صفر بنویسید.</p>
      {link && !sent && <ConnectionGuide link={link} />}
      {sent && <AuthField label="کد ورود" name="code" dir="ltr" inputMode="numeric" autoComplete="one-time-code"
        autoFocus required readOnly={request.isPending} maxLength={CODE_LENGTH} value={code} onChange={event => changeCode(event.target.value)} />}
      {request.isError && <AuthNotice error>{error || 'درخواست انجام نشد. دوباره تلاش کنید.'}</AuthNotice>}
      <AuthSubmit pending={request.isPending || (sent && code.length !== CODE_LENGTH)}>{request.isPending ? 'لطفاً صبر کنید…' : sent ? 'تأیید و ورود' : link ? 'ارسال کد ورود در تلگرام' : 'اتصال شماره به ربات تلگرام'}</AuthSubmit>
      {!link && !sent && <button className="site-button w-full" type="button" disabled={!mobile.trim() || request.isPending} onClick={() => request.mutate('code')}>ارسال کد ورود در تلگرام</button>}
      {sent && <button type="button" className="site-button w-full" disabled={request.isPending} onClick={() => request.mutate('code')}>ارسال دوبارهٔ کد</button>}
      {(sent || link) && <button type="button" className="site-button w-full" disabled={request.isPending} onClick={() => reset(mobile)}>بازگشت به مرحلهٔ اول</button>}
    </form>
  </AuthCard></div>;
}
