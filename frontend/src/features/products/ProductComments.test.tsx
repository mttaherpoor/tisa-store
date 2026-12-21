import { notify, ToastViewport } from '../../shared/notifications';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post, allPages } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), allPages: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post }, allPages, errorMessage: () => 'خطا' }));
import { ProductComments } from './ProductComments';
afterEach(() => { cleanup(); notify.dismissAll(); get.mockReset(); post.mockReset(); allPages.mockReset(); });
function mount(authenticated = false, canReview = false, resource: 'courses' | 'posts' = 'courses') {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ProductComments slug="gis" canReview={canReview} resource={resource} authenticated={authenticated} /><ToastViewport /></QueryClientProvider>);
}
it('renders approved comments as text and offers login to guests', async () => {
  allPages.mockResolvedValue([{ id: 1, author: 'Writer', body: '<img src=x onerror=alert(1)>', stars: '4', datetime_created: '2026-01-01T10:00:00Z' }]);
  mount();
  expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
  expect(document.querySelector('img')).toBeNull();
  expect(screen.getByRole('link', { name: 'ورود' })).toHaveAttribute('href', expect.stringContaining('/accounts/login/?next='));
  expect(screen.queryByRole('button', { name: 'ارسال دیدگاه' })).not.toBeInTheDocument();
});
it('submits a moderated comment with CSRF initialization without showing it as approved', async () => {
  allPages.mockResolvedValue([]);
  get.mockResolvedValue({ data: {} });
  post.mockResolvedValue({ data: { id: 9, active: false } });
  mount(true, true);
  fireEvent.change(await screen.findByLabelText('متن دیدگاه'), { target: { value: '  مفید بود  ' } });
  expect(screen.getByRole('button', { name: 'ارسال دیدگاه' })).toBeDisabled();
  fireEvent.click(screen.getByRole('radio', { name: '۴ از ۵' }));
  fireEvent.click(screen.getByRole('button', { name: 'ارسال دیدگاه' }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/courses/gis/comments/', { body: 'مفید بود', stars: '4' }));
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
it('hides the course form for signed-in non-buyers', async () => {
  allPages.mockResolvedValue([]);
  mount(true);
  expect(await screen.findByText(/فقط خریداران/)).toBeInTheDocument();
  expect(screen.queryByLabelText('متن دیدگاه')).not.toBeInTheDocument();
});
it('lets signed-in readers rate blog posts with stars without a purchase', async () => {
  allPages.mockResolvedValue([{ id: 1, author: 'Writer', body: 'Great', stars: '5', datetime_created: '2026-01-01T10:00:00Z' }]);
  get.mockResolvedValue({ data: {} });
  post.mockResolvedValue({ data: { active: false } });
  mount(true, false, 'posts');
  expect(await screen.findByRole('img', { name: '۵ از ۵' })).toBeInTheDocument();
  expect(screen.getAllByRole('radio')).toHaveLength(5);
  fireEvent.change(screen.getByLabelText('متن دیدگاه'), { target: { value: 'مقاله خوبی بود' } });
  const third = screen.getByRole('radio', { name: '۳ از ۵' });
  fireEvent.click(third);
  expect(third).toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'ارسال دیدگاه' }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/posts/gis/comments/', { body: 'مقاله خوبی بود', stars: '3' }));
  await waitFor(() => expect(third).not.toBeChecked());
});
