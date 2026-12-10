import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post } }));
import { SignupPage, isVerificationPending } from './SignupPage';
afterEach(() => { cleanup(); get.mockReset(); post.mockReset(); });
function mount() {
  render(<QueryClientProvider client={new QueryClient()}><SignupPage /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('نام کاربری'), { target: { value: 'buyer' } });
  fireEvent.change(screen.getByLabelText('ایمیل'), { target: { value: 'buyer@example.test' } });
  fireEvent.change(screen.getByLabelText('رمز عبور'), { target: { value: 'Strong-password-473!' } });
  fireEvent.change(screen.getByLabelText('تکرار رمز عبور'), { target: { value: 'Strong-password-473!' } });
}
it('recognizes the pending verification flow after registration', async () => {
  get.mockResolvedValue({ data: {} });
  post.mockRejectedValue({ response: { status: 401, data: { data: { flows: [{ id: 'verify_email', is_pending: true }] } } } });
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'ثبت‌نام' }));
  expect(await screen.findByRole('status')).toHaveTextContent('پیوند تأیید');
  expect(post).toHaveBeenCalledWith('/api/v1/auth/browser/v1/auth/signup', { username: 'buyer', email: 'buyer@example.test', password: 'Strong-password-473!' });
  expect(get.mock.invocationCallOrder[0]).toBeLessThan(post.mock.invocationCallOrder[0]);
});
it('shows a real validation failure instead of claiming registration succeeded', async () => {
  get.mockResolvedValue({ data: {} });
  post.mockRejectedValue({ response: { status: 400, data: { errors: [{ message: 'Username already exists' }] } } });
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'ثبت‌نام' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Username already exists'));
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
it('does not treat an unrelated 401 as a successful signup', () => {
  expect(isVerificationPending({ response: { status: 401, data: { data: { flows: [{ id: 'login' }] } } } })).toBe(false);
  expect(isVerificationPending(new Error('offline'))).toBe(false);
});

it('explains the password rules and prevents signup until the passwords match', () => {
  mount();
  const password = screen.getByLabelText('رمز عبور');
  const confirmation = screen.getByLabelText('تکرار رمز عبور');
  expect(password).toHaveAccessibleDescription(/حداقل ۸ کاراکتر/);
  expect(confirmation).toHaveAttribute('placeholder', 'رمز عبور را دوباره وارد کنید');
  expect(screen.getByText('قبلاً حساب ساخته‌اید؟')).toBeInTheDocument();

  fireEvent.change(confirmation, { target: { value: 'Different-password-473!' } });
  fireEvent.click(screen.getByRole('button', { name: 'ثبت‌نام' }));
  expect(confirmation).toHaveAccessibleDescription('رمز عبور و تکرار آن یکسان نیستند.');
  expect(get).not.toHaveBeenCalled();
  expect(post).not.toHaveBeenCalled();
});
