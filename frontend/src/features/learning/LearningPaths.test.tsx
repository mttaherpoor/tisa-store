import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get }, errorMessage: () => 'خطا' }));
import { LearningPathDetail, LearningPathList } from './LearningPaths';
const path = { id: 1, title: 'GIS Path', slug: 'gis', description: 'Introduction\nsecond line', short_description: 'Learn GIS', difficulty: 'inter', steps: [{ id: 2, title: 'Map', description: 'Exercise', estimated_hours: 3, is_optional: true, is_project: true, resource_url: 'https://example.org/', course: { slug: 'gis-course', title: 'GIS course' } }] };
function mount(element: React.ReactNode) { return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{element}</QueryClientProvider>); }
afterEach(() => { cleanup(); get.mockReset(); history.replaceState(null, '', '/'); });
it('loads a page and preserves existing links and page navigation', async () => {
  history.replaceState(null, '', '/?page=2');
  get.mockResolvedValue({ data: { results: [path], count: 25, next: 'next', previous: 'previous' } });
  mount(<LearningPathList />);
  expect(await screen.findByRole('heading', { name: 'GIS Path' })).toBeInTheDocument();
  expect(get).toHaveBeenCalledWith('/api/v1/learning-paths/?page_size=12&page=2');
  expect(screen.getByRole('link', { name: /مشاهده مسیر/ })).toHaveAttribute('href', '/api/v1/site/learning/gis/');
  expect(screen.getByRole('link', { name: 'قبلی' })).toHaveAttribute('href', '?page=1');
  expect(screen.getByRole('link', { name: 'بعدی' })).toHaveAttribute('href', '?page=3');
  expect(screen.getByText(/۳ ساعت/)).toBeInTheDocument();
});
it('renders the learning journey, linked course, external resource and overview', async () => {
  get.mockResolvedValue({ data: path });
  mount(<LearningPathDetail slug="gis" />);
  expect(await screen.findByRole('heading', { name: 'GIS Path' })).toBeInTheDocument();
  expect(screen.getByText('اختیاری')).toBeInTheDocument();
  expect(screen.getByText(/پروژه عملی/)).toBeInTheDocument();
  expect(screen.getByText('سطح: متوسط')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /مشاهده دوره/ })).toHaveAttribute('href', '/api/v1/site/products/gis-course/');
  expect(screen.getByRole('link', { name: 'منبع خارجی' })).toHaveAttribute('rel', 'noopener noreferrer');
});
it('supports the existing last-page URL', async () => {
  history.replaceState(null, '', '/?page=last');
  get.mockResolvedValue({ data: { results: [path], count: 25, next: null, previous: 'previous' } });
  mount(<LearningPathList />);
  expect(await screen.findByRole('link', { name: 'قبلی' })).toHaveAttribute('href', '?page=2');
  expect(get).toHaveBeenCalledWith('/api/v1/learning-paths/?page_size=12&page=last');
});
it('offers a retry when fetching a path fails', async () => {
  get.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ data: { ...path, steps: [] } });
  mount(<LearningPathDetail slug="gis" />);
  fireEvent.click(await screen.findByRole('button', { name: 'تلاش دوباره' }));
  expect(await screen.findByText('هنوز مرحله‌ای وجود ندارد.')).toBeInTheDocument();
});
