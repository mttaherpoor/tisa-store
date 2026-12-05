import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, allPages } = vi.hoisted(() => ({ get: vi.fn(), allPages: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get }, allPages, errorMessage: () => 'خطا' }));
import { BlogList } from './BlogList';
afterEach(() => { cleanup(); get.mockReset(); allPages.mockReset(); history.replaceState(null, '', '/'); });
it('filters posts and preserves category in navigation', async () => {
  history.replaceState(null, '', '/?category=GIS&page=2');
  allPages.mockResolvedValue([{ id:1, name:'GIS' }]);
  get.mockResolvedValue({ data:{ results:[{ id:1, title:'Maps', slug:'maps', text:'<p>Intro</p>', datetime_created:'2025-01-01T00:00:00Z' }], previous:'prev', next:'next', count:21 } });
  render(<QueryClientProvider client={new QueryClient()}><BlogList staff /></QueryClientProvider>);
  expect(await screen.findByRole('heading', {name:'Maps'})).toBeInTheDocument();
  expect(get).toHaveBeenCalledWith('/api/v1/posts/?page_size=9&page=2&site_order=true&category_name=GIS');
  expect(screen.getByText('Intro')).toBeInTheDocument();
  expect(screen.getByRole('link', {name:/ادامه مطلب/})).toHaveAttribute('href', '/api/v1/site/blog/maps/');
  expect(screen.getByRole('link', {name:'بعدی'})).toHaveAttribute('href', '?category=GIS&page=3');
  expect(screen.getByRole('link', {name:'ایجاد مقاله'})).toHaveAttribute('href', '/api/v1/site/blog/create/');
});
