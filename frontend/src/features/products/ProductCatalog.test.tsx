import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post, allPages } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), allPages: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post }, allPages, errorMessage: () => 'خطا' }));
import { ProductCatalog } from './ProductCatalog';
const product = { id: 7, slug: 'gis', title: 'GIS', price: 100, image: null, short_description: 'Course' };
afterEach(() => { cleanup(); get.mockReset(); post.mockReset(); allPages.mockReset(); history.replaceState(null, '', '/'); });
function mount() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ProductCatalog /></QueryClientProvider>);
}
it('uses existing search and category links and preserves filters in pagination', async () => {
  history.replaceState(null, '', '/?q=map&category=GIS&page=2');
  allPages.mockResolvedValue([{ id: 1, title: 'GIS' }]);
  get.mockResolvedValue({ data: { results: [product], next: 'next', previous: 'previous' } });
  mount();
  expect(await screen.findByRole('heading', { name: 'GIS' })).toBeInTheDocument();
  expect(get).toHaveBeenCalledWith('/api/v1/products/?page_size=9&page=2&search=map&category_title=GIS');
  expect(screen.getByLabelText('دسته‌بندی')).toHaveValue('GIS');
  expect(screen.getByRole('link', { name: 'قبلی' })).toHaveAttribute('href', '?q=map&category=GIS&page=1');
  expect(screen.getByRole('link', { name: 'بعدی' })).toHaveAttribute('href', '?q=map&category=GIS&page=3');
  expect(screen.getByRole('link', { name: /مشاهده دوره/ })).toHaveAttribute('href', '/api/v1/site/products/gis/');
});
it('adds a course to the cart using the CSRF bootstrap', async () => {
  allPages.mockResolvedValue([]);
  get.mockResolvedValue({ data: { results: [product], next: null, previous: null } });
  post.mockResolvedValue({ data: {} });
  mount();
  fireEvent.click(await screen.findByRole('button', { name: /افزودن به سبد/ }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/cart/', { product_id: 7, quantity: 1 }));
  expect(get).toHaveBeenCalledWith('/api/v1/cart/');
  expect(await screen.findByText('به سبد اضافه شد.')).toBeInTheDocument();
});
it('shows a retryable error when the catalog fails', async () => {
  allPages.mockResolvedValue([]);
  get.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: { results: [], next: null, previous: null } });
  mount();
  fireEvent.click(await screen.findByRole('button', { name: 'تلاش دوباره' }));
  expect(await screen.findByText('دوره‌ای پیدا نشد.')).toBeInTheDocument();
});
