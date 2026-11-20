import { useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HomeSection, type SectionConfig } from './HomeSection';
import './style.css';

const client = new QueryClient();
function Island({ host, config }: { host: HTMLElement; config: SectionConfig }) {
  useLayoutEffect(() => {
    const display = host.style.display;
    host.hidden = true;
    host.style.display = 'none';
    return () => { host.hidden = false; host.style.display = display; };
  }, [host]);
  return <HomeSection {...config} />;
}
for (const host of document.querySelectorAll<HTMLElement>('[data-home-section]')) {
  const { kind, endpoint, detailBase } = host.dataset;
  if (!kind || !endpoint || !detailBase || !['products', 'posts', 'learning-paths', 'faqs'].includes(kind)) continue;
  const target = document.createElement('div');
  target.className = 'tisa-home';
  host.before(target);
  createRoot(target).render(<QueryClientProvider client={client}><Island host={host} config={{ kind: kind as SectionConfig['kind'], endpoint, detailBase, locale: document.documentElement.lang }} /></QueryClientProvider>);
}
