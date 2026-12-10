import { expect, it } from 'vitest';
import { resolvePage } from './page-registry';

function pageData(values: Record<string, string>) {
  const host = document.createElement('div');
  Object.assign(host.dataset, values);
  return host.dataset;
}

it('passes server-rendered page data to a parameterized page', () => {
  const page = resolvePage(pageData({ page: 'product-detail', productSlug: 'gis', authenticated: 'true' }));
  expect(page?.props).toMatchObject({ slug: 'gis', authenticated: true });
});

it('ignores unknown pages and detail pages without a slug', () => {
  expect(resolvePage(pageData({ page: 'constructor' }))).toBeNull();
  expect(resolvePage(pageData({ page: 'blog-detail' }))).toBeNull();
});
