import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { CourseSearch } from './CourseSearch';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get } }));

afterEach(() => {
  cleanup();
  get.mockReset();
  vi.useRealTimers();
});

it('requests only the final term after 300 ms and never searches for blank input', async () => {
  vi.useFakeTimers();
  get.mockResolvedValue({ data: { results: [{ id: 1, title: 'GIS', slug: 'gis' }] } });
  render(<QueryClientProvider client={new QueryClient()}><CourseSearch /></QueryClientProvider>);
  const input = screen.getByRole('searchbox', { name: 'جستجوی دوره' });
  expect(get).not.toHaveBeenCalled();

  fireEvent.change(input, { target: { value: 'gi' } });
  await act(async () => { await vi.advanceTimersByTimeAsync(250); });
  fireEvent.change(input, { target: { value: 'gis' } });
  await act(async () => { await vi.advanceTimersByTimeAsync(299); });
  expect(get).not.toHaveBeenCalled();
  await act(async () => { await vi.advanceTimersByTimeAsync(2); });
  expect(get).toHaveBeenCalledExactlyOnceWith('/api/v1/products/?search=gis&page_size=5', { signal: expect.any(AbortSignal) });
  await act(async () => { await vi.advanceTimersByTimeAsync(5); });
  expect(screen.getByRole('link', { name: 'GIS' })).toHaveAttribute('href', '/products/gis/');
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(screen.queryByRole('link', { name: 'GIS' })).not.toBeInTheDocument();

  fireEvent.change(input, { target: { value: '   ' } });
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  expect(get).toHaveBeenCalledTimes(1);
});
