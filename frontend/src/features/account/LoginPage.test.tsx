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
it('initializes CSRF and signs in by email before returning to an internal path', async () => {
  history.replaceState(null, '', '/accounts/login/?next=%2Fcart%2F');
  get.mockResolvedValue({ data: {} });
  post.mockResolvedValue({ data: {} });
  const done = mount();
  fireEvent.change(screen.getByLabelText('ایمیل یا نام کاربری'), { target: { value: 'buyer@example.test' } });
  fireEvent.change(screen.getByLabelText('رمز عبور'), { target: { value: 'password' } });
  fireEvent.click(screen.getByRole('button', { name: 'ورود' }));
  await waitFor(() => expect(done).toHaveBeenCalledWith('/cart/'));
  expect(get).toHaveBeenCalledWith('/api/v1/auth/browser/v1/config');
  expect(post).toHaveBeenCalledWith('/api/v1/auth/browser/v1/auth/login', { email: 'buyer@example.test', password: 'password' });
  expect(get.mock.invocationCallOrder[0]).toBeLessThan(post.mock.invocationCallOrder[0]);
});
it('shows a failure without navigating when login is rejected', async () => {
  get.mockResolvedValue({ data: {} });
  post.mockRejectedValue(new Error('invalid'));
  const done = mount();
  fireEvent.change(screen.getByLabelText('ایمیل یا نام کاربری'), { target: { value: 'buyer' } });
  fireEvent.change(screen.getByLabelText('رمز عبور'), { target: { value: 'wrong' } });
  fireEvent.click(screen.getByRole('button', { name: 'ورود' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('ورود انجام نشد');
  expect(post).toHaveBeenCalledWith('/api/v1/auth/browser/v1/auth/login', { username: 'buyer', password: 'wrong' });
  expect(done).not.toHaveBeenCalled();
});
it('rejects external and malformed return destinations', () => {
  const origin = 'https://store.example';
  for (const value of ['https://evil.example/', '//evil.example/', '\\\\evil.example/', 'javascript:alert(1)']) {
    expect(safeLoginDestination(value, origin)).toBe('/');
  }
  expect(safeLoginDestination('/cart/?x=1', origin)).toBe('/cart/?x=1');
  expect(safeLoginDestination('https://store.example//evil.example/', origin)).toBe('/');
});
it('reveals or hides the password without submitting the form or clearing the input', () => {
  mount();
  const password = screen.getByLabelText('رمز عبور');
  fireEvent.change(password, { target: { value: 'sample-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'نمایش رمز عبور' }));
  expect(password).toHaveAttribute('type', 'text');
  expect(password).toHaveValue('sample-password');
  fireEvent.click(screen.getByRole('button', { name: 'پنهان کردن رمز عبور' }));
  expect(password).toHaveAttribute('type', 'password');
  expect(post).not.toHaveBeenCalled();
});
