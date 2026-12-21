import { notify, ToastViewport } from '../../shared/notifications';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get, post }, errorMessage: () => 'خطا' }));
import { ProductActions } from './ProductActions';
afterEach(() => { cleanup(); notify.dismissAll(); get.mockReset(); post.mockReset(); });
it('initializes the session before saving a wishlist item', async () => {
  get.mockResolvedValue({ data: {} }); post.mockResolvedValue({ data: {} });
  render(<QueryClientProvider client={new QueryClient()}><ProductActions productId={7} /><ToastViewport /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره در علاقه‌مندی‌ها' }));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/wishlist/', { product_id: 7, quantity: 1 }));
  expect(get).toHaveBeenCalledWith('/api/v1/cart/');
  expect(get.mock.invocationCallOrder[0]).toBeLessThan(post.mock.invocationCallOrder[0]);
  expect(await screen.findByRole('status')).toHaveTextContent('به علاقه‌مندی‌ها اضافه شد.');
});
