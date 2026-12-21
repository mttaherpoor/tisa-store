import { notify, ToastViewport } from '../../shared/notifications';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, post } = vi.hoisted(() => ({ get:vi.fn(), post:vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({accountApi:{get, post}, errorMessage:() => 'خطا'}));
import { CategoryCreate } from './CategoryCreate';
afterEach(() => { cleanup(); notify.dismissAll(); get.mockReset(); post.mockReset(); });
it('submits trimmed category through authenticated API and displays errors', async () => {
  get.mockResolvedValue({}); post.mockRejectedValue(new Error('denied'));
  render(<QueryClientProvider client={new QueryClient()}><CategoryCreate /><ToastViewport /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('نام دسته‌بندی'), {target:{value:' GIS '}});
  fireEvent.change(screen.getByLabelText('توضیحات'), {target:{value:'Maps'}});
  fireEvent.click(screen.getByRole('button', {name:'ذخیره دسته‌بندی'}));
  await waitFor(() => expect(post).toHaveBeenCalledWith('/api/v1/blog-categories/', {name:'GIS', description:'Maps'}));
  expect(get).toHaveBeenCalledWith('/api/v1/me/');
  expect(await screen.findByRole('alert')).toHaveTextContent('خطا');
});

it('keeps validation errors inside the form without a second toast', async () => {
  get.mockResolvedValue({});
  post.mockRejectedValue({ isAxiosError: true, response: { status: 400 } });
  render(<QueryClientProvider client={new QueryClient()}><CategoryCreate /><ToastViewport /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('نام دسته‌بندی'), { target: { value: 'GIS' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره دسته‌بندی' }));
  expect((await screen.findByRole('alert')).closest('form')).not.toBeNull();
  expect(screen.getAllByText('خطا')).toHaveLength(1);
});
