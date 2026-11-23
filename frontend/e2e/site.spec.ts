import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('home renders API sections and fits the viewport', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', {name:'E2E GIS Course'})).toBeVisible();
  await expect(page.getByRole('heading', {level:1})).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa']).analyze();
  expect(result.violations).toEqual([]);
});

test('login, cart and idempotent checkout reach an explicit mocked payment', async ({page}) => {
  await page.goto('/accounts/login/');
  await page.locator('[name="login"]').fill('e2e@example.test');
  await page.locator('[name="password"]').fill('tisa-e2e-only-123');
  await page.locator('form button[type="submit"]').click();
  await page.goto('/products/e2e-gis/');
  await page.getByRole('button',{name:'افزودن به سبد',exact:true}).click();
  await expect(page.getByRole('status')).toHaveText('ثبت شد.');
  await page.goto('/cart/');
  await expect(page.getByText('E2E GIS Course',{exact:true})).toBeVisible();
  await page.goto('/order/create/');
  await page.getByLabel('نام',{exact:true}).fill('Test');
  await page.getByLabel('نام خانوادگی',{exact:true}).fill('Buyer');
  await page.getByLabel('تلفن',{exact:true}).fill('09120000000');
  await page.getByRole('button',{name:'شروع سفارش تازه'}).click();
  await page.getByRole('button',{name:'ثبت سفارش',exact:true}).click();
  await expect(page.getByRole('button',{name:'پرداخت با زرین‌پال'})).toBeVisible();
  // Never contact a real gateway from a browser smoke test.
  await page.route('**/api/v1/orders/*/pay/', route => route.fulfill({ json:{payment_url:'http://127.0.0.1:8099/accounts/profile/#orders'} }));
  await page.getByRole('button',{name:'پرداخت با زرین‌پال'}).click();
  await expect(page.getByRole('heading',{name:'سفارش‌های من'})).toBeVisible();
  await expect(page.getByText(/در انتظار پرداخت/).first()).toBeVisible();
  await expect(page.getByRole('button',{name:/فایل‌های سفارش/})).toHaveCount(0);
});
