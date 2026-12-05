import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post } }));
import { PasswordResetPage } from './PasswordResetPage';
afterEach(() => { cleanup(); get.mockReset(); post.mockReset(); });
function mount() {
  render(<QueryClientProvider client={new QueryClient()}><PasswordResetPage /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('ایمیل'), { target: { value: 'buyer@example.test' } });
}
it('requests a reset and shows a non-enumerating message', async () => {
  get.mockResolvedValue({ data: {} });
  post.mockResolvedValue({ data: {} });
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'ارسال پیوند بازیابی' }));
  expect(await screen.findByRole('status')).toHaveTextContent('اگر این ایمیل');
  expect(post).toHaveBeenCalledWith('/api/v1/auth/browser/v1/auth/password/request', { email: 'buyer@example.test' });
  expect(get.mock.invocationCallOrder[0]).toBeLessThan(post.mock.invocationCallOrder[0]);
});
it('shows an error and does not claim delivery when request fails', async () => {
  get.mockResolvedValue({ data: {} });
  post.mockRejectedValue(new Error('offline'));
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'ارسال پیوند بازیابی' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('درخواست ارسال نشد'));
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
