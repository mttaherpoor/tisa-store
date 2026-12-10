import { createRoot, hydrateRoot } from 'react-dom/client';
import { HomeChrome } from './HomeChrome';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SiteHeader, SiteFooter } from './SiteChrome';
import { resolvePage } from './page-registry';
import '../shared/styles/style.css';

const client = new QueryClient();
const page = document.querySelector<HTMLElement>('#react-page[data-page]');
const content = page ? resolvePage(page.dataset) : null;
if (page && content) {
  page.classList.add('tisa-home');
  const app = <QueryClientProvider client={client}>{content}</QueryClientProvider>;
  if (page.hasAttribute('data-prerendered')) hydrateRoot(page, app);
  else createRoot(page).render(app);
}

const header = document.querySelector<HTMLElement>('#site-header');
const notices = document.getElementById('home-notices');
if (header) createRoot(header).render(<QueryClientProvider client={client}>
  {notices ? <HomeChrome host={header} notices={notices} /> : <SiteHeader host={header} />}
</QueryClientProvider>);
const footer = document.getElementById('site-footer');
if (footer) createRoot(footer).render(<SiteFooter />);
