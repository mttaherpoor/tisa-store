import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, request, post } = vi.hoisted(() => ({ get: vi.fn(), request: vi.fn(), post: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, request, post }, errorMessage: () => 'خطا' }));
import { Cart } from './Cart';
afterEach(() => { cleanup(); get.mockReset(); request.mockReset(); post.mockReset(); });
it('shows a digital course without a quantity picker and can remove it', async () => {
  const item = { product: { id: 7, slug: 'gis', title: 'GIS' }, quantity: 1, total_price: 100 };
  get.mockResolvedValue({ data: { items: [item], total_price: 100, count: 1 } });
  render(<QueryClientProvider client={new QueryClient()}><Cart /></QueryClientProvider>);
  const summary = await screen.findByRole('complementary', { name: 'خلاصه خرید' });
  expect(within(summary).getByRole('link', { name: 'ادامه خرید' })).toHaveAttribute('href', '/order/create/');
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  expect(summary).toHaveTextContent('۱۰۰ تومان');
  request.mockResolvedValueOnce({ data: { items: [], total_price: 0, count: 0 } });
  fireEvent.click(screen.getByRole('button', { name: 'حذف GIS' }));
  expect(await screen.findByText('سبد خرید خالی است.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'مشاهده دوره‌ها' })).toHaveAttribute('href', '/courses/');
  expect(screen.queryByText('ادامه خرید')).not.toBeInTheDocument();
});

it('continues a zero-total cart without visiting checkout', async () => {
  const product = { id: 7, slug: 'gis', title: 'GIS', price: 0, original_price: 500 };
  get.mockResolvedValue({ data: { items: [{ product, quantity: 1, total_price: 0 }], total_price: 0, count: 1 } });
  post.mockReturnValue(new Promise(() => {}));
  render(<QueryClientProvider client={new QueryClient()}><Cart authenticated /></QueryClientProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'ادامه خرید' }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/orders/enroll/', { product_ids: [7] }));
  expect(document.querySelector('a[href="/order/create/"]')).toBeNull();
});
