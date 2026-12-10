import { afterEach, expect, it } from 'vitest';
import { formatMessage, storefrontLocale, translate, translateMessages } from './i18n';

afterEach(() => document.documentElement.removeAttribute('lang'));

it('defaults to Persian and preserves English source text in English mode', () => {
  expect(storefrontLocale()).toBe('fa');
  expect(translate('Shopping Cart')).toBe('سبد خرید');
  document.documentElement.lang = 'en-US';
  expect(translate('Shopping Cart')).toBe('Shopping Cart');
  expect(translate('Untranslated message', 'fa-IR')).toBe('Untranslated message');
});

it('uses the supplied locale for prerendering and keeps contextual variants', () => {
  document.documentElement.lang = 'en';
  expect(translateMessages({ login: 'Login', retries: 'Try again' }, 'fa-IR')).toEqual({
    login: 'ورود',
    retries: 'تلاش دوباره',
  });
  expect(translate('Sign out', 'fa', 'heading')).toBe('خروج از حساب');
  expect(translate('Sign out', 'fa')).toBe('خروج');
});

it('fills order confirmation placeholders in the selected language', () => {
  expect(formatMessage('Order {id} placed.', { id: 12 })).toBe('سفارش 12 ثبت شد.');
  document.documentElement.lang = 'en';
  expect(formatMessage('Order {id} placed.', { id: 12 })).toBe('Order 12 placed.');
});
