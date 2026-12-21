import { notify, ToastViewport } from '../../shared/notifications';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post, allPages, request } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), allPages: vi.fn(), request: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post, request }, allPages, errorMessage: () => 'خطا' }));
import { ProfilePage } from './ProfilePage';
afterEach(() => { cleanup(); notify.dismissAll(); get.mockReset(); post.mockReset(); allPages.mockReset(); request.mockReset(); history.replaceState(null, '', '/'); });
function mount() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ProfilePage /><ToastViewport /></QueryClientProvider>);
}
it('opens the orders section from its existing URL hash', async () => {
  history.replaceState(null, '', '/#orders');
  allPages.mockResolvedValue([]);
  mount();
  expect(await screen.findByRole('heading', { name: 'سفارش‌های من' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'سوابق خرید' })).toHaveAttribute('aria-current', 'page');
});

it('saves profile details without sending an empty image', async () => {
  history.replaceState(null, '', '/#profile-info');
  get.mockResolvedValue({ data: { id: 1, mobile: '09123456789', first_name: 'Old' } });
  request.mockResolvedValue({ data: {} });
  mount();
  const name = await screen.findByLabelText('نام', { exact: true });
  expect(screen.getByText('09123456789')).toBeInTheDocument();
  expect(screen.queryByText('تغییر رمز عبور')).not.toBeInTheDocument();
  expect(name).toHaveValue('Old');
  fireEvent.change(name, { target: { value: 'New' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره تغییرات' }));
  expect(await screen.findByText('تغییرات ثبت شد.')).toBeInTheDocument();
  const [submitted] = request.mock.calls[0];
  expect(submitted).toMatchObject({ method: 'patch', url: '/api/v1/me/' });
  expect(submitted.data.get('first_name')).toBe('New');
  expect(submitted.data.has('profile_image')).toBe(false);
});

it('lets the user undo photo removal before saving', async () => {
  history.replaceState(null, '', '/#profile-info');
  const profile = { id: 1, mobile: '09123456789', profile_image: '/media/current.png' };
  get.mockResolvedValue({ data: profile });
  request.mockResolvedValue({ data: { ...profile, profile_image: null } });
  mount();
  const photo = await screen.findByAltText('تصویر پروفایل');
  expect(photo).toHaveAttribute('src', profile.profile_image);
  fireEvent.click(screen.getByText('حذف عکس'));
  expect(photo).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('انصراف'));
  expect(screen.getByAltText('تصویر پروفایل')).toHaveAttribute('src', profile.profile_image);
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('حذف عکس'));
  fireEvent.click(screen.getByText('ذخیره تغییرات'));
  await screen.findByText('تغییرات ثبت شد.');
  expect(request.mock.calls[0][0].data.get('profile_image')).toBe('');
  expect(screen.queryByAltText('تصویر پروفایل')).toBeNull();
});

it('submits a support ticket from the support tab', async () => {
  history.replaceState(null, '', '/#support');
  get.mockResolvedValue({ data: {} });
  allPages.mockResolvedValue([]);
  request.mockResolvedValue({ data: {} });
  mount();
  fireEvent.change(await screen.findByLabelText('پیام'), { target: { value: 'Help with GIS' } });
  fireEvent.click(screen.getByRole('button', { name: 'ارسال تیکت' }));
  await waitFor(() => expect(request).toHaveBeenCalledWith({
    method: 'post', url: '/api/v1/tickets/', data: { subject: 'technical', message: 'Help with GIS' },
  }));
});

it('removes a wishlist item and reloads the list', async () => {
  history.replaceState(null, '', '/#wishlist');
  get.mockResolvedValue({ data: {} });
  allPages.mockResolvedValueOnce([{ id: 5, product: { id: 2, title: 'GIS', slug: 'gis' } }]).mockResolvedValue([]);
  request.mockResolvedValue({ data: {} });
  mount();
  fireEvent.click(await screen.findByRole('button', { name: 'حذف GIS' }));
  expect(await screen.findByText('علاقه‌مندی‌ها خالی است.')).toBeInTheDocument();
  expect(request).toHaveBeenCalledWith({ method: 'delete', url: '/api/v1/wishlist/5/' });
});
