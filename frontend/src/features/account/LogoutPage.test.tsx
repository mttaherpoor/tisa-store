import { notify, ToastViewport } from '../../shared/notifications';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { remove } = vi.hoisted(() => ({ remove: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { post: remove } }));
import { LogoutPage } from './LogoutPage';
afterEach(() => { cleanup(); notify.dismissAll(); remove.mockReset(); sessionStorage.clear(); history.replaceState(null, '', '/'); });
it('ends the Django session and clears checkout metadata', async () => {
  remove.mockResolvedValue({ status: 204 });
  sessionStorage.setItem('tisa-checkout-order-id', '1');
  const done = vi.fn();
  render(<QueryClientProvider client={new QueryClient()}><LogoutPage onLoggedOut={done} /><ToastViewport /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'خروج' }));
  await waitFor(() => expect(done).toHaveBeenCalledWith('/'));
  expect(remove).toHaveBeenCalledWith('/api/v1/auth/logout/');
  expect(sessionStorage.getItem('tisa-checkout-order-id')).toBeNull();
});
it('does not navigate on a CSRF failure', async () => {
  remove.mockRejectedValue({ response: { status: 403 } });
  const done = vi.fn();
  render(<QueryClientProvider client={new QueryClient()}><LogoutPage onLoggedOut={done} /><ToastViewport /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'خروج' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('خروج انجام نشد');
  expect(done).not.toHaveBeenCalled();
});
it('offers a return to the profile without ending the session', () => {
  render(<QueryClientProvider client={new QueryClient()}><LogoutPage /><ToastViewport /></QueryClientProvider>);
  expect(screen.getByRole('heading', { name: 'خروج از حساب' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'بازگشت به حساب' })).toHaveAttribute('href', '/accounts/profile/');
  expect(remove).not.toHaveBeenCalled();
});
