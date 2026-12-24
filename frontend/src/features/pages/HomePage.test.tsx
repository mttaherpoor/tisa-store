import { cleanup, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';

vi.mock('../../shared/site-settings', () => ({ useSiteSettings: () => ({ data: undefined }) }));

vi.mock('axios', () => ({ default: { create: () => ({
  get: (url: string) => Promise.resolve({ data: {
    count: url.includes('/courses/') ? 7 : url.includes('/posts/') ? 19 : 0,
    results: [],
  } }),
}) } }));
import { HomePage } from './HomePage';

afterEach(cleanup);
it('shows total course and free-resource counts from the API', async () => {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <HomePage locale="fa" />
  </QueryClientProvider>);
  const courses = screen.getByText('دوره‌های تخصصی', { selector: 'p' }).parentElement!;
  const resources = screen.getByText('منابع رایگان', { selector: 'p' }).parentElement!;
  expect(await within(courses).findByText('۷')).toBeInTheDocument();
  expect(await within(resources).findByText('۱۹')).toBeInTheDocument();
});
