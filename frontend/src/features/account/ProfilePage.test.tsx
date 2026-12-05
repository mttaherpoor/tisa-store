import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post, allPages } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), allPages: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post }, allPages, errorMessage: () => 'خطا' }));
import { ProfilePage } from './ProfilePage';
afterEach(() => { cleanup(); get.mockReset(); post.mockReset(); allPages.mockReset(); history.replaceState(null, '', '/'); });
function mount() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ProfilePage /></QueryClientProvider>);
}
it('opens the orders section from its existing URL hash', async () => {
  history.replaceState(null, '', '/#orders');
  allPages.mockResolvedValue([]);
  mount();
  expect(await screen.findByRole('heading', { name: 'سفارش‌های من' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'سوابق خرید' })).toHaveAttribute('aria-current', 'page');
});
it('validates confirmation and changes the password through headless API', async () => {
  history.replaceState(null, '', '/#security');
  get.mockResolvedValue({ data: {} });
  post.mockResolvedValue({ data: {} });
  mount();
  fireEvent.change(screen.getByLabelText('رمز عبور فعلی'), { target: { value: 'current' } });
  fireEvent.change(screen.getByLabelText('رمز عبور جدید'), { target: { value: 'new-password' } });
  fireEvent.change(screen.getByLabelText('تکرار رمز عبور جدید'), { target: { value: 'different' } });
  fireEvent.click(screen.getByRole('button', { name: 'تغییر رمز عبور' }));
  expect(screen.getByRole('alert')).toHaveTextContent('یکسان نیستند');
  expect(post).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('تکرار رمز عبور جدید'), { target: { value: 'new-password' } });
  fireEvent.click(screen.getByRole('button', { name: 'تغییر رمز عبور' }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/auth/browser/v1/account/password/change', { current_password: 'current', new_password: 'new-password' }));
  expect(await screen.findByText('رمز عبور تغییر کرد.')).toBeInTheDocument();
  expect(screen.getByLabelText('رمز عبور جدید')).toHaveValue('');
});
