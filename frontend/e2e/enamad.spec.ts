import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';

const code = 'WNPcQ2KHHxeHUvKiav9DoB7wbK8QjUaW';
const origin = 'https://trustseal.enamad.ir';

test('home footer contains the official trust seal only on the homepage', async ({ page }) => {
  await page.route(`${origin}/logo.aspx*`, route => route.fulfill({
    status: 200, contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="125" height="136"></svg>',
  }));
  await page.goto('/');
  const footer = page.locator('#site-footer footer');
  const seal = footer.locator(`a[href="${origin}/?id=681033&Code=${code}"]`);
  await expect(seal).toHaveCount(1);
  await expect(seal).toHaveAttribute('referrerpolicy', 'origin');
  await expect(seal).toHaveAttribute('target', '_blank');
  await expect(seal).toHaveAccessibleName('اعتبارسنجی نماد اعتماد الکترونیکی تیسا ویستا');
  const image = seal.locator('img');
  await expect(image).toHaveAttribute('src', `${origin}/logo.aspx?id=681033&Code=${code}`);
  await expect(image).toHaveAttribute('referrerpolicy', 'origin');
  await expect(image).toHaveAttribute('code', code);
  await expect(image).toHaveAttribute('alt', '');
  await expect(image).toHaveAttribute('style', 'cursor:pointer');
  await expect(image).toHaveAttribute('loading', 'lazy');
  await image.scrollIntoViewIfNeeded();
  await expect(image).toBeVisible();
  const box = await image.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.goto('/courses/');
  await expect(page.locator('#site-footer footer')).toBeVisible();
  await expect(page.locator(`#site-footer a[href^="${origin}/"]`)).toHaveCount(0);
});

test('prerendered Caddy homepage mounts the React footer', async ({ page }) => {
  await page.route('**/static/home/**', route => {
    const path = new URL(route.request().url()).pathname.slice('/static/home/'.length);
    return route.fulfill({ path: resolve('dist', path) });
  });
  await page.route(url => url.pathname === '/', route => route.fulfill({ path: resolve('dist/homepages/fa.html'), contentType: 'text/html' }));
  await page.route(`${origin}/logo.aspx*`, route => route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="125" height="136"></svg>',
  }));
  await page.goto('/');
  const image = page.locator(`#site-footer footer a[href="${origin}/?id=681033&Code=${code}"] img`);
  await image.scrollIntoViewIfNeeded();
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute('loading', 'lazy');
  const box = await image.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
});
