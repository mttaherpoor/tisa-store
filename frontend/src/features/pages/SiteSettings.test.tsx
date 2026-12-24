import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const get = vi.hoisted(() => vi.fn());
vi.mock('../../shared/api/account-api', () => ({ accountApi: { get }, cartCountChanged: 'cart-changed' }));
vi.mock('../home/HomeSection', () => ({
  HomeSection: () => null,
  useHomeSectionQuery: () => ({ data: { count: 0 } }),
}));
vi.mock('../account/AccountPanel', () => ({ useAccountProfile: () => ({}) }));
vi.mock('../products/CourseSearch', () => ({ CourseSearch: () => null }));

import { HomePage } from './HomePage';
import { SiteFooter, SiteHeader } from '../../app/SiteChrome';

const settings = {
  configured: true, sections_configured: true, site_name: 'نام سایت', site_name_en: 'Example Site',
  site_description: '', logo: '/media/logo.webp', logo_dark: null, favicon: '/media/icon.webp', default_og_image: null,
  seo_title: 'Example title', seo_description: 'Example description', robots_index_enabled: true,
  support_phone: '', support_email: '', support_telegram: '', contact_address: '', working_hours: '',
  footer_description: 'Footer description', copyright_text: 'Copyright example',
  show_hero: true, show_banners: true, show_featured_products: true, show_social_links: true,
  social_links: [{ label: 'Social', url: 'https://example.test/' }],
  footer_groups: [{ title: 'Links', links: [{ label: 'Contact', url: '/contactus/' }] }],
  hero: { title: '<script>text</script>', subtitle: 'A subtitle', description: 'Hero description', desktop_image: '/media/desktop.webp', mobile_image: '/media/mobile.webp', primary_button_label: 'Browse', primary_button_url: '/courses/', secondary_button_label: '', secondary_button_url: '' },
  banners: [{ title: 'A banner', description: 'Banner description', desktop_image: null, mobile_image: null, target_url: '/courses/', placement: 'home' }],
  sections: [{ section_key: 'posts', title: 'Resources', sort_order: 0 }],
};

beforeEach(() => { get.mockReset(); document.head.innerHTML = '<link rel="icon" href="/default.png"><meta name="description">'; });
afterEach(cleanup);

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const host = document.createElement('div');
  return render(<QueryClientProvider client={client}><SiteHeader host={host} /><HomePage locale="en" /><SiteFooter /></QueryClientProvider>);
}

it('shares a fetch across header, home and footer and renders configured content as text', async () => {
  get.mockResolvedValue({ data: settings });
  renderPage();
  expect(await screen.findByText('<script>text</script>')).toBeInTheDocument();
  expect(document.querySelector('script')).toBeNull();
  expect(document.querySelector('picture source')).toHaveAttribute('srcset', '/media/mobile.webp');
  expect(screen.getByRole('heading', { name: 'A banner' })).toBeInTheDocument();
  expect(screen.getByText('Footer description')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Social' })).toHaveAttribute('href', 'https://example.test/');
  expect(screen.getByRole('navigation', { name: 'Links' })).toBeInTheDocument();
  expect(document.title).toBe('Example title');
  expect(document.querySelector('link[rel="icon"]')).toHaveAttribute('href', '/media/icon.webp');
  expect(get).toHaveBeenCalledTimes(1);
});

it('keeps fallback branding and hero when settings fail to load', async () => {
  get.mockRejectedValue(new Error('offline'));
  renderPage();
  expect(screen.getAllByText('TisaVista').length).toBeGreaterThan(0);
  expect(screen.getByText('GIS & Better Decision Making')).toBeInTheDocument();
  await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
});

it('hides the hero and banners when the presentation flags are disabled', async () => {
  get.mockResolvedValue({ data: { ...settings, show_hero: false, show_banners: false } });
  renderPage();
  await screen.findByText('Footer description');
  expect(screen.queryByText('<script>text</script>')).not.toBeInTheDocument();
  expect(screen.queryByText('A banner')).not.toBeInTheDocument();
});
