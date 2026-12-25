import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Exercise the real compiled bundle and CSS without a running backend; the API is
// checked independently by Django tests. The build must precede this test.
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const images = fileURLToPath(new URL('../../backend/static/images/', import.meta.url));
const manifest = JSON.parse(readFileSync(resolve(dist, '.vite/manifest.json'), 'utf8'));
const entry: { file: string; css?: string[] } = manifest['src/main.tsx'];
const origin = 'http://instructor.test';

test('course instructor remains readable and accessible at each viewport', async ({ page }) => {
  await page.route(`${origin}/**`, async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/courses/e2e-gis/') {
      const styles = (entry.css ?? []).map(file => `<link rel="stylesheet" href="/static/home/${file}">`).join('');
      const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta name="viewport" content="width=device-width, initial-scale=1">${styles}<script type="module" src="/static/home/${entry.file}"></script></head><body><main><div id="react-page" data-page="product-detail" data-product-slug="e2e-gis" data-authenticated="false"></div></main></body></html>`;
      return route.fulfill({ contentType: 'text/html', body: html });
    }
    if (path === '/api/v1/courses/e2e-gis/') return route.fulfill({ json: {
      id: 1, slug: 'e2e-gis', title: 'دوره نمونه', short_description: '', description: '',
      original_price: 500, discount_percent: 0, price: 500, image: null, category: null,
      instructor: { id: 1, display_name: 'مدرس نمونه', biography: 'معرفی مدرس', avatar: '/static/images/favicon.png' },
    } });
    if (path === '/api/v1/courses/e2e-gis/comments/') return route.fulfill({ json: { count: 0, next: null, previous: null, results: [] } });
    const base = path.startsWith('/static/home/') ? dist : path.startsWith('/static/images/') ? images : null;
    if (base) {
      const prefix = base === dist ? '/static/home/' : '/static/images/';
      const file = resolve(base, decodeURIComponent(path.slice(prefix.length)));
      if (!file.startsWith(`${resolve(base)}${sep}`)) return route.fulfill({ status: 404 });
      try {
        const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : file.endsWith('.woff2') ? 'font/woff2' : file.endsWith('.webp') ? 'image/webp' : 'image/png';
        return route.fulfill({ contentType: type, body: readFileSync(file) });
      } catch { return route.fulfill({ status: 404 }); }
    }
    return route.fulfill({ status: 404 });
  });
  await page.goto(`${origin}/courses/e2e-gis/`);
  const section = page.locator('[aria-labelledby="course-instructor"]');
  await expect(section.getByRole('heading', { name: 'مدرس نمونه' })).toBeVisible();
  await expect(section.getByText('معرفی مدرس')).toBeVisible();
  await expect(section.locator('img')).toHaveAttribute('alt', '');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).include('[aria-labelledby="course-instructor"]').withTags(['wcag2a', 'wcag2aa']).analyze()).violations).toEqual([]);
});
