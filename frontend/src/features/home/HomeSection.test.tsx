import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('axios', () => ({ default: { create: () => ({ get }) } }));
import { HomeSection } from './HomeSection';
afterEach(() => { cleanup(); get.mockReset(); });
function renderSection(kind: 'products' | 'faqs' = 'products', locale = 'fa') {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><HomeSection kind={kind} endpoint="/api/v1/products/" detailBase="/api/v1/site/products/" locale={locale} /></QueryClientProvider>);
}
describe('home API sections', () => {
  it('shows loading while waiting', () => {
    get.mockReturnValue(new Promise(() => {}));
    renderSection();
    expect(screen.getByRole('status')).toHaveTextContent('در حال دریافت');
  });
  it('renders a real product link and localized price', async () => {
    get.mockResolvedValue({ data: { results: [{ id: 1, title: 'GIS', slug: 'gis', price: 1200, short_description: 'Learn GIS', image: null }] } });
    renderSection();
    expect(await screen.findByRole('link')).toHaveAttribute('href', '/api/v1/site/products/gis/');
    expect(screen.getByText(/۱٬۲۰۰/)).toHaveTextContent('تومان');
  });
  it('shows an empty state', async () => {
    get.mockResolvedValue({ data: { results: [] } });
    renderSection();
    expect(await screen.findByText('هنوز محتوایی در این بخش وجود ندارد.')).toBeInTheDocument();
  });
  it('recovers from failure when retry is clicked', async () => {
    get.mockRejectedValue(new Error('offline'));
    renderSection();
    const retry = await screen.findByRole('button', { name: 'تلاش دوباره' }, { timeout: 5000 });
    get.mockResolvedValue({ data: { results: [] } });
    fireEvent.click(retry);
    expect(await screen.findByText('هنوز محتوایی در این بخش وجود ندارد.')).toBeInTheDocument();
  });
  it('renders FAQ text safely with native keyboard controls', async () => {
    get.mockResolvedValue({ data: { results: [{ id: 1, question: 'Why GIS?', answer: '<script>unsafe</script>' }] } });
    renderSection('faqs', 'en');
    expect(await screen.findByText('Why GIS?')).toHaveProperty('tagName', 'SUMMARY');
    expect(screen.getByText('<script>unsafe</script>')).toBeInTheDocument();
    expect(document.querySelector('script')).toBeNull();
  });
});
