import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('home renders API sections and fits the viewport', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('dir', testInfo.project.name === 'mobile-rtl' ? 'rtl' : 'ltr');
  await expect(page.getByRole('heading', {name:'E2E GIS Course'})).toBeVisible();
  await expect(page.getByRole('heading', {level:1})).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (testInfo.project.name.startsWith('mobile')) {
    const toggle = page.locator('button[aria-controls="mainNavbar"]');
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#mainNavbar')).toBeVisible();
    await expect(page.locator('#mainNavbar')).not.toHaveClass(/collapsing/);
    await toggle.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#mainNavbar')).toBeHidden();
  }
  const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze();
  expect(result.violations).toEqual([]);
});

test('login, cart and idempotent checkout reach an explicit mocked payment', async ({page}) => {
  await page.goto('/accounts/login/');
  await page.locator('[name="login"]').fill('e2e@example.test');
  await page.locator('[name="password"]').fill('tisa-e2e-only-123');
  await page.locator('form button[type="submit"]').click();
  await page.goto('/products/e2e-gis/');
  await expect.poll(() => page.locator('main img').first().evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  await page.getByRole('button',{name:'افزودن به سبد',exact:true}).click();
  await expect(page.getByRole('status')).toHaveText('ثبت شد.');
  await page.goto('/cart/');
  await expect(page.getByRole('link',{name:'E2E GIS Course',exact:true})).toBeVisible();
  await page.goto('/order/create/');
  await page.getByLabel('نام',{exact:true}).fill('Test');
  await page.getByLabel('نام خانوادگی',{exact:true}).fill('Buyer');
  await page.getByLabel('تلفن',{exact:true}).fill('09120000000');
  await page.getByRole('button',{name:'شروع سفارش تازه'}).click();
  // Persist the order, then simulate a lost success response. An explicit retry
  // must reuse the same checkout key and return the already-created order.
  let firstOrderId: number | undefined;
  await page.route('**/api/v1/orders/checkout/', async route => {
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    firstOrderId = (await response.json()).id;
    await route.fulfill({status:503, json:{error:{message:'Simulated lost checkout response'}}});
    await page.unroute('**/api/v1/orders/checkout/');
  });
  await page.getByRole('button',{name:'ثبت سفارش',exact:true}).click();
  await expect(page.getByRole('alert').filter({hasText:'Simulated lost checkout response'})).toBeVisible();
  const retryResponse = page.waitForResponse(response => response.url().endsWith('/api/v1/orders/checkout/') && response.request().method() === 'POST');
  await page.getByRole('button',{name:'ثبت سفارش',exact:true}).click();
  const retriedOrder = await (await retryResponse).json();
  expect(firstOrderId).toBeDefined();
  expect(retriedOrder.id).toBe(firstOrderId);
  await expect(page.getByRole('button',{name:'پرداخت با زرین‌پال'})).toBeVisible();
  // Never contact a real gateway from a browser smoke test.
  await page.route('**/api/v1/orders/*/pay/', route => route.fulfill({ json:{payment_url:'http://127.0.0.1:8099/accounts/profile/#orders'} }));
  await page.getByRole('button',{name:'پرداخت با زرین‌پال'}).click();
  await expect(page.getByRole('heading',{name:'سفارش‌های من'})).toBeVisible();
  await expect(page.getByText(/در انتظار پرداخت/).first()).toBeVisible();
  await expect(page.getByRole('button',{name:/فایل‌های سفارش/})).toHaveCount(0);
});
