export function productUrl(slug: string): string {
  return `/api/v1/site/products/${encodeURIComponent(slug)}/`;
}

export function formatLocalizedNumber(value: number, language: 'fa' | 'en'): string {
  return new Intl.NumberFormat(language === 'fa' ? 'fa-IR' : 'en-US').format(value);
}
