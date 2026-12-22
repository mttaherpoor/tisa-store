import { expect, test } from '@playwright/test';

for (const dir of ['rtl', 'ltr']) {
  test('server messages stack and respect ' + dir, async ({ page, isMobile }) => {
    await page.route('**/courses/', async route => {
      const response = await route.fetch();
      const html = (await response.text())
        .replace('lang="fa" dir="rtl"', 'lang="' + (dir === 'rtl' ? 'fa' : 'en') + '" dir="' + dir + '"')
        .replace('<main id="main-content">', `<div id="server-messages">
          <div data-tag="error">First</div><div data-tag="warning">Second</div>
          <div data-tag="success">Third</div><div data-tag="info">Fourth</div>
        </div><main id="main-content">`);
      await route.fulfill({ response, body: html });
    });
    await page.goto('/courses/');
    const cards = page.locator('.toast-card');
    await expect(cards).toHaveText(['First', 'Second', 'Third']);
    await expect(page.locator('#server-messages')).toHaveCount(0);
    const stack = page.locator('.toast-stack');
    const gap = isMobile ? '16px' : '24px';
    await expect(stack).toHaveCSS('bottom', gap);
    await expect(stack).toHaveCSS(dir === 'rtl' ? 'right' : 'left', gap);
    await expect(cards.first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await page.locator('html').evaluate(node => node.dataset.theme = 'dark');
    await expect(cards.first()).toHaveCSS('background-color', 'rgb(15, 23, 42)');
    const back = stack.locator(".toast-row").first();
    await expect(back).toHaveCSS("height", "10px");
    if (!isMobile) {
      await cards.last().hover();
      await expect(cards.last().locator('.toast-progress')).toHaveCSS('animation-play-state', 'paused');
    }
    else await cards.last().locator('span').tap();
    await expect(stack).toHaveAttribute('data-expanded', 'true');
    await expect.poll(async () => (await back.boundingBox())?.height).toBeGreaterThan(40);
    await expect(cards.first().locator('.toast-progress')).toHaveCount(0);
    await cards.nth(1).getByRole('button').click();
    await expect(cards).toHaveText(['First', 'Third', 'Fourth']);
  });
}
