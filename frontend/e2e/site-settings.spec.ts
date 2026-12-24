import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('public settings render on desktop and mobile without horizontal overflow', async ({ page }) => {
  await page.route('**/api/v1/site-settings/', route => route.fulfill({ json: {
    configured: true, sections_configured: true, site_name: 'نام نمونه', site_name_en: 'Example',
    site_description: '', logo: null, logo_dark: null, favicon: null, default_og_image: null,
    seo_title: 'عنوان نمونه', seo_description: 'توضیح نمونه', robots_index_enabled: true,
    support_phone: '', support_email: '', support_telegram: '', contact_address: '', working_hours: '',
    footer_description: 'پابرگ نمونه', copyright_text: 'حق نشر نمونه',
    show_hero: true, show_banners: true, show_featured_products: true, show_social_links: true,
    social_links: [{ label: 'Telegram', url: 'https://example.test/' }],
    footer_groups: [{ title: 'پیوندها', links: [{ label: 'تماس', url: '/contactus/' }] }],
    hero: { title: 'عنوان اصلی نمونه', subtitle: '', description: 'توضیح اصلی', desktop_image: null, mobile_image: null, primary_button_label: '', primary_button_url: '', secondary_button_label: '', secondary_button_url: '' },
    banners: [{ title: 'بنر نمونه', description: 'توضیح بنر', desktop_image: null, mobile_image: null, target_url: '', placement: 'home' }],
    sections: [{ section_key: 'products', title: 'دوره‌های نمونه', sort_order: 0 }],
  } }));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'عنوان اصلی نمونه' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'بنر نمونه' })).toBeVisible();
  await expect(page.getByText('پابرگ نمونه')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations).toEqual([]);
});
