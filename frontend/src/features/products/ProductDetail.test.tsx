import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post, allPages } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), allPages: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post }, allPages, errorMessage: () => 'خطا' }));
import { ProductDetail } from './ProductDetail';
afterEach(() => { cleanup(); get.mockReset(); post.mockReset(); allPages.mockReset(); });
function mount() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ProductDetail slug="gis" authenticated={false} /></QueryClientProvider>);
}
it('renders product details, actions and public comments from APIs', async () => {
  get.mockResolvedValue({ data: { id: 7, slug: 'gis', title: 'GIS', price: 500, image: null, description: '<p>Safe content</p>', short_description: 'Course' } });
  allPages.mockResolvedValue([]);
  mount();
  expect(await screen.findByRole('heading', { name: 'GIS', level: 1 })).toBeInTheDocument();
  expect(screen.getByText('Safe content')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'افزودن به سبد' })).toBeInTheDocument();
  expect(await screen.findByText('هنوز دیدگاهی ثبت نشده است.')).toBeInTheDocument();
  expect(get).toHaveBeenCalledWith('/api/v1/courses/gis/');
});
it('allows retry if product retrieval fails', async () => {
  get.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: { id: 7, slug: 'gis', title: 'GIS', price: 500, description: '', short_description: '' } });
  allPages.mockResolvedValue([]);
  mount();
  fireEvent.click(await screen.findByRole('button', { name: 'تلاش دوباره' }));
  expect(await screen.findByRole('heading', { name: 'GIS' })).toBeInTheDocument();
});

it('shows the original price struck through and shows a zero price for a full discount', async () => {
  get.mockResolvedValue({ data: { id: 7, slug: 'gis', title: 'GIS', price: 0, original_price: 500, discount_percent: 100, description: '' } });
  allPages.mockResolvedValue([]);
  mount();
  expect(await screen.findByText('۵۰۰ تومان', { selector: 'del' })).toHaveClass('decoration-red-600');
  expect(screen.getByText('۰ تومان')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'افزودن به سبد' })).toBeInTheDocument();
});
