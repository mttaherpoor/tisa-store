import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post } }));
import { LoginPage, safeLoginDestination } from './LoginPage';
afterEach(() => { cleanup(); get.mockReset(); post.mockReset(); history.replaceState(null, '', '/'); });
function mount(onAuthenticated = vi.fn()) {
  render(<QueryClientProvider client={new QueryClient()}><LoginPage onAuthenticated={onAuthenticated} /></QueryClientProvider>);
  return onAuthenticated;
}
it('rejects external and malformed return destinations', () => {
  const origin = 'https://store.example';
  for (const value of ['https://evil.example/', '//evil.example/', '\\\\evil.example/', 'javascript:alert(1)']) {
    expect(safeLoginDestination(value, origin)).toBe('/');
  }
  expect(safeLoginDestination('/cart/?x=1', origin)).toBe('/cart/?x=1');
  expect(safeLoginDestination('https://store.example//evil.example/', origin)).toBe('/');
});

function fillMobile() {
  fireEvent.change(screen.getByLabelText('شماره موبایل'), { target: { value: '۰۹۱۲۳۴۵۶۷۸۹' } });
}
it('requests a link and shows the Telegram guide and copy action', async () => {
  const link = 'https://t.me/test_bot?start=test';
  post.mockResolvedValue({ data: { link } });
  mount();
  fillMobile();
  fireEvent.click(screen.getByText('اتصال شماره به ربات تلگرام'));
  expect(await screen.findByText('راهنمای اتصال به تلگرام')).toBeInTheDocument();
  expect(post).toHaveBeenCalledWith('/api/v1/auth/telegram/', { mobile: '09123456789' });
  expect(screen.getByRole('link', { name: 'باز کردن ربات' })).toHaveAttribute('href', link);
  expect(screen.getByText('کپی لینک')).toBeInTheDocument();
  expect(screen.queryByLabelText('کد ورود')).toBeNull();
});
it.each([['/cart/', '/cart/'], ['//example.org/', '/']])('verifies six digits and safely handles next=%s', async (next, expected) => {
  history.replaceState(null, '', '/accounts/login/?next=' + encodeURIComponent(next));
  post.mockResolvedValue({ data: null });
  const done = mount();
  fillMobile();
  fireEvent.click(screen.getByText('ارسال کد ورود در تلگرام'));
  const input = await screen.findByLabelText('کد ورود');
  expect(post).toHaveBeenCalledWith('/api/v1/auth/telegram/code/', { mobile: '09123456789' });
  expect(input).toHaveAttribute('autocomplete', 'one-time-code');
  fireEvent.change(input, { target: { value: '۰۱۲۳۴' } });
  expect(screen.getByText('تأیید و ورود')).toBeDisabled();
  expect(post).toHaveBeenCalledTimes(1);
  fireEvent.change(input, { target: { value: '۰۱۲۳۴۵' } });
  await waitFor(() => expect(done).toHaveBeenCalledWith(expected));
  expect(post).toHaveBeenCalledTimes(2);
  expect(post).toHaveBeenCalledWith('/api/v1/auth/telegram/verify/', { mobile: '09123456789', code: '012345' });
});
it('shows how to activate an unlinked Telegram account', async () => {
  post.mockRejectedValue({ response: { data: { detail: 'ابتدا شماره موبایل را به ربات تلگرام متصل کنید.' } } });
  mount();
  fillMobile();
  fireEvent.click(screen.getByText('ارسال کد ورود در تلگرام'));
  expect(await screen.findByRole('alert')).toHaveTextContent('ابتدا شماره موبایل را به ربات تلگرام متصل کنید.');
});

it('submits the country code with a foreign number', async () => {
  post.mockResolvedValue({ data: { link: 'https://t.me/test_bot?start=test' } });
  mount();
  fireEvent.change(screen.getByLabelText('کد کشور'), { target: { value: '+44' } });
  fireEvent.change(screen.getByLabelText('شماره موبایل'), { target: { value: '7911123456' } });
  fireEvent.click(screen.getByText('اتصال شماره به ربات تلگرام'));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/auth/telegram/', { mobile: '+447911123456' }));
});

it('finds and selects a country by name or calling code', async () => {
  post.mockResolvedValue({ data: { link: 'https://t.me/test_bot?start=test' } });
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'انتخاب کشور' }));
  fireEvent.change(screen.getByLabelText('جستجوی کشور'), { target: { value: 'ترکیه' } });
  fireEvent.click(screen.getByRole('button', { name: /ترکیه/ }));
  expect(screen.getByLabelText('کد کشور')).toHaveValue('+90');
  fireEvent.change(screen.getByLabelText('شماره موبایل'), { target: { value: '5321234567' } });
  fireEvent.click(screen.getByText('اتصال شماره به ربات تلگرام'));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/auth/telegram/', { mobile: '+905321234567' }));
});
