import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post } }));
import { ConfirmEmailPage, isVerifiedUnauthenticated } from './ConfirmEmailPage';
afterEach(() => { cleanup(); get.mockReset(); post.mockReset(); });
function mount(key: string) {
  render(<QueryClientProvider client={new QueryClient()}><ConfirmEmailPage confirmationKey={key} /></QueryClientProvider>);
}
it('requires a click and recognizes the unauthenticated verified response', async () => {
  get.mockResolvedValue({ data: {} });
  post.mockRejectedValue({ response: { status: 401, data: { status: 401, data: { flows: [{ id: 'login' }, { id: 'signup' }] } } } });
  mount('valid-key');
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'تأیید ایمیل' }));
  expect(await screen.findByRole('status')).toHaveTextContent('ایمیل شما تأیید شد');
  expect(post).toHaveBeenCalledWith('/api/v1/auth/browser/v1/auth/email/verify', { key: 'valid-key' });
});
it('shows invalid links without sending a request', () => {
  mount('');
  expect(screen.getByRole('alert')).toHaveTextContent('نامعتبر');
  expect(post).not.toHaveBeenCalled();
});
it('does not treat pending verification or unrelated failures as success', () => {
  expect(isVerifiedUnauthenticated({ response: { status: 401, data: { status: 401, data: { flows: [{ id: 'login' }, { id: 'verify_email', is_pending: true }] } } } })).toBe(false);
  expect(isVerifiedUnauthenticated({ response: { status: 400 } })).toBe(false);
  expect(isVerifiedUnauthenticated(new Error('offline'))).toBe(false);
});
