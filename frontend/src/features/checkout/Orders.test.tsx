import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post, allPages } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), allPages:vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi:{ get, post }, allPages, errorMessage:()=>'خطا' }));
import { Orders } from './Orders';
afterEach(() => { cleanup(); get.mockReset(); post.mockReset(); allPages.mockReset(); });
it('loads purchased file metadata on demand without creating a signed URL', async () => {
  allPages.mockResolvedValue([{ id:1, is_paid:true, total_price:500, datetime_created:'2026-11-21T00:00:00Z', items:[] }]);
  get.mockResolvedValue({data:[{id:7,title:'Lesson',filename:'lesson.mp4'}]});
  render(<QueryClientProvider client={new QueryClient()}><Orders /></QueryClientProvider>);
  fireEvent.click(await screen.findByRole('button',{name:'فایل‌های سفارش ۱'}));
  expect(await screen.findByRole('button',{name:'دانلود lesson.mp4'})).toBeInTheDocument();
  expect(get).toHaveBeenCalledWith('/api/v1/orders/1/files/');
  expect(post).not.toHaveBeenCalled();
  expect(screen.queryByRole('button',{name:'پرداخت با زرین‌پال'})).not.toBeInTheDocument();
});
