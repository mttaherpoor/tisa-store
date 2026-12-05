import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, remove } = vi.hoisted(() => ({ get: vi.fn(), remove: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, delete: remove } }));
import { LogoutPage } from './LogoutPage';
afterEach(() => { cleanup(); get.mockReset(); remove.mockReset(); sessionStorage.clear(); history.replaceState(null, '', '/'); });
it('accepts allauth logged-out response and clears checkout metadata', async () => {
  get.mockResolvedValue({ data: {} });
  remove.mockRejectedValue({ response: { status: 401, data: { status: 401, meta: { is_authenticated: false } } } });
  sessionStorage.setItem('tisa-checkout-order-id', '1');
  const done = vi.fn();
  render(<QueryClientProvider client={new QueryClient()}><LogoutPage onLoggedOut={done} /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'خروج' }));
  await waitFor(() => expect(done).toHaveBeenCalledWith('/api/v1/site/'));
  expect(remove).toHaveBeenCalledWith('/api/v1/auth/browser/v1/auth/session');
  expect(get.mock.invocationCallOrder[0]).toBeLessThan(remove.mock.invocationCallOrder[0]);
  expect(sessionStorage.getItem('tisa-checkout-order-id')).toBeNull();
});
it('does not navigate on a CSRF failure', async () => {
  get.mockResolvedValue({ data: {} });
  remove.mockRejectedValue({ response: { status: 403 } });
  const done = vi.fn();
  render(<QueryClientProvider client={new QueryClient()}><LogoutPage onLoggedOut={done} /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'خروج' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('خروج انجام نشد');
  expect(done).not.toHaveBeenCalled();
});
