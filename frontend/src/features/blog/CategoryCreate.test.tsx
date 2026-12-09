import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post } = vi.hoisted(() => ({ get:vi.fn(), post:vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({accountApi:{get, post}, errorMessage:() => 'خطا'}));
import { CategoryCreate } from './CategoryCreate';
afterEach(() => { cleanup(); get.mockReset(); post.mockReset(); });
it('submits trimmed category through authenticated API and displays errors', async () => {
  get.mockResolvedValue({}); post.mockRejectedValue(new Error('denied'));
  render(<QueryClientProvider client={new QueryClient()}><CategoryCreate /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('نام دسته‌بندی'), {target:{value:' GIS '}});
  fireEvent.change(screen.getByLabelText('توضیحات'), {target:{value:'Maps'}});
  fireEvent.click(screen.getByRole('button', {name:'ذخیره دسته‌بندی'}));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/blog-categories/', {name:'GIS', description:'Maps'}));
  expect(get).toHaveBeenCalledWith('/api/v1/auth/browser/v1/config');
  expect(await screen.findByRole('alert')).toHaveTextContent('خطا');
});
