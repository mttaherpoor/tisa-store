import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get, allPages } = vi.hoisted(() => ({ get: vi.fn(), allPages: vi.fn() }));
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get }, allPages, errorMessage: () => 'خطا' }));
import { BlogDetail } from './BlogDetail';
afterEach(() => { cleanup(); get.mockReset(); allPages.mockReset(); });
it('renders article, PDF and moderated comments using public API', async () => {
  get.mockResolvedValue({data:{id:5, title:'GIS', text:'<p>Article body</p>', author:'writer', datetime_created:'2025-01-01T00:00:00Z', pdf:'/media/file.pdf', pdf_filename:'file.pdf'}});
  allPages.mockResolvedValue([{id:2, author:'reader', body:'Useful', stars:'5', datetime_created:'2025-01-01T00:00:00Z'}]);
  render(<QueryClientProvider client={new QueryClient()}><BlogDetail slug="gis" authenticated={false} staff author="writer" pdf="/media/file.pdf" pdfName="file.pdf" /></QueryClientProvider>);
  expect(await screen.findByRole('heading', {name:'GIS'})).toBeInTheDocument();
  expect(screen.getByText('Article body')).toBeInTheDocument();
  expect(screen.getByRole('link', {name:'file.pdf'})).toHaveAttribute('href', '/media/file.pdf');
  expect(screen.getByRole('link', {name:'ویرایش'})).toHaveAttribute('href', '/api/v1/site/blog/5/update/');
  expect(await screen.findByText('Useful')).toBeInTheDocument();
  expect(allPages).toHaveBeenCalledWith('/api/v1/posts/gis/comments/?page_size=100');
});
