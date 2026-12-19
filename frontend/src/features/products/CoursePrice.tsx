import { formatLocalizedNumber } from '../../shared/catalog';
import { storefrontLocale, translate } from '../../shared/i18n';

type Price = { price?: number; original_price?: number };

export function CoursePrice({ product, language = storefrontLocale() }: { product: Price; language?: 'fa' | 'en' }) {
  const { price, original_price } = product;
  if (price == null) return null;
  const amount = (value: number) => `${formatLocalizedNumber(value, language)} ${translate('Toman', language)}`;
  return <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1">
    {original_price != null && original_price > price &&
      <del className="text-sm font-normal text-slate-500 decoration-red-600 decoration-2 dark:text-slate-400 dark:decoration-red-400">{amount(original_price)}</del>
    }
    <span>{amount(price)}</span>
  </span>;
}
