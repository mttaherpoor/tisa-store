import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post, allPages } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), allPages: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post }, allPages, errorMessage: () => 'خطا' }));
import { ProductComments } from './ProductComments';
afterEach(() => { cleanup(); get.mockReset(); post.mockReset(); allPages.mockReset(); });
function mount(authenticated = false) {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ProductComments slug="gis" authenticated={authenticated} /></QueryClientProvider>);
}
it('renders approved comments as text and offers login to guests', async () => {
  allPages.mockResolvedValue([{ id: 1, author: 'Writer', body: '<img src=x onerror=alert(1)>', stars: '4', datetime_created: '2026-01-01T10:00:00Z' }]);
  mount();
  expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
  expect(document.querySelector('img')).toBeNull();
  expect(screen.getByRole('link', { name: 'ورود' })).toHaveAttribute('href', expect.stringContaining('/api/v1/site/accounts/login/?next='));
  expect(screen.queryByRole('button', { name: 'ارسال دیدگاه' })).not.toBeInTheDocument();
});
it('submits a moderated comment with CSRF initialization without showing it as approved', async () => {
  allPages.mockResolvedValue([]);
  get.mockResolvedValue({ data: {} });
  post.mockResolvedValue({ data: { id: 9, active: false } });
  mount(true);
  fireEvent.change(await screen.findByLabelText('متن دیدگاه'), { target: { value: '  مفید بود  ' } });
  fireEvent.change(screen.getByLabelText('امتیاز'), { target: { value: '4' } });
  fireEvent.click(screen.getByRole('button', { name: 'ارسال دیدگاه' }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/products/gis/comments/', { body: 'مفید بود', stars: '4' }));
  expect(get).toHaveBeenCalledWith('/api/v1/cart/');
  expect(await screen.findByText('دیدگاه شما ثبت شد و پس از تأیید نمایش داده می‌شود.')).toBeInTheDocument();
  expect(screen.queryByText('مفید بود')).not.toBeInTheDocument();
});
it('allows retry when comment loading fails', async () => {
  allPages.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([]);
  mount();
  fireEvent.click(await screen.findByRole('button', { name: 'تلاش دوباره' }));
  expect(await screen.findByText('هنوز دیدگاهی ثبت نشده است.')).toBeInTheDocument();
});
