import persianMessages from '../locales/fa.json';

type Locale = string | boolean;
const persian: Readonly<Record<string, string>> = persianMessages;

export function storefrontLocale() {
  const language = typeof document === 'undefined' ? '' : document.documentElement.lang;
  return !language || language.toLowerCase().startsWith('fa') ? 'fa' : 'en';
}

export function translate(english: string, locale: Locale = storefrontLocale(), context?: string): string {
  const isPersian = typeof locale === 'boolean' ? locale : locale.toLowerCase().startsWith('fa');
  if (!isPersian) return english;
  const key = context ? `${english}|${context}` : english;
  return Object.hasOwn(persian, key) ? persian[key] : english;
}

export function translateMessages<Key extends string>(messages: Record<Key, string>, locale: Locale = storefrontLocale()) {
  const localized = { ...messages };
  for (const key of Object.keys(messages) as Key[]) {
    localized[key] = translate(messages[key], locale);
  }
  return localized;
}

export function formatMessage(english: string, values: Readonly<Record<string, string | number>>) {
  return translate(english).replace(/\{(\w+)\}/g, (placeholder, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : placeholder,
  );
}
