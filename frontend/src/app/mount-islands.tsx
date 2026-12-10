import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SiteHeader, SiteFooter } from './SiteChrome';
import { resolvePage } from './page-registry';
import '../shared/styles/style.css';

const client = new QueryClient();
const page = document.querySelector<HTMLElement>('#react-page[data-page]');
const content = page ? resolvePage(page.dataset) : null;
if (page && content) {
  page.classList.add('tisa-home');
  createRoot(page).render(<QueryClientProvider client={client}>{content}</QueryClientProvider>);
}

const header = document.querySelector<HTMLElement>('#site-header');
if (header) createRoot(header).render(<SiteHeader host={header} />);
const footer = document.getElementById('site-footer');
if (footer) createRoot(footer).render(<SiteFooter />);
