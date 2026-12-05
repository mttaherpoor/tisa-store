import { expect, it } from 'vitest';
import { formatLocalizedNumber, productUrl } from './catalog';
it('builds a safely encoded product URL', () => {
  expect(productUrl('دوره/۱')).toBe('/api/v1/site/products/%D8%AF%D9%88%D8%B1%D9%87%2F%DB%B1/');
});
it('formats numbers for the selected language', () => {
  expect(formatLocalizedNumber(1200, 'fa')).toBe('۱٬۲۰۰');
  expect(formatLocalizedNumber(1200, 'en')).toBe('1,200');
});
