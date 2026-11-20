import { useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HomeSection, type SectionConfig } from './HomeSection';
import './style.css';
import { Account } from './Account';
import { Cart } from './Cart';
import { Checkout } from './Checkout';
import { Orders } from './Orders';
import { ProductActions } from './ProductActions';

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

for (const host of document.querySelectorAll<HTMLElement>('[data-account-section], [data-cart-panel], [data-product-actions], [data-checkout-panel], [data-orders-panel]')) {
  const target = document.createElement('div');
  target.className = 'tisa-home';
  host.before(target);
  const section = host.dataset.accountSection;
  const content = host.hasAttribute('data-orders-panel') ? <Orders /> : host.hasAttribute('data-checkout-panel') ? <Checkout /> : host.hasAttribute('data-cart-panel') ? <Cart /> : host.hasAttribute('data-product-actions') ? <ProductActions productId={Number(host.dataset.productActions)} /> : <Account section={section as 'profile' | 'tickets' | 'wishlist'} />;
  function Panel() {
    useLayoutEffect(() => { host.style.display = 'none'; }, []);
    return content;
  }
  createRoot(target).render(<QueryClientProvider client={client}><Panel /></QueryClientProvider>);
}

function activateAccountTab() {
  if (!location.hash) return;
  for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-bs-toggle="pill"]')) {
    if (link.getAttribute('href') === location.hash) { link.click(); break; }
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', activateAccountTab, { once: true });
else activateAccountTab();
window.addEventListener('hashchange', activateAccountTab);
