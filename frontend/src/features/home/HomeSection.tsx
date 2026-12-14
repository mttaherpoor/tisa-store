import { translateMessages } from '../../shared/i18n';
import axios from 'axios';
import { formatLocalizedNumber } from '../../shared/catalog';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import { useQuery } from '@tanstack/react-query';
import type { LucideIcon } from 'lucide-react';
import type { components } from '../../schema';

type Schemas = components['schemas'];
type Item = Schemas['Product'] | Schemas['Post'] | Schemas['Path'] | Schemas['FAQ'];
export type SectionKind = 'products' | 'posts' | 'learning-paths' | 'faqs';
export type SectionConfig = { kind: SectionKind; endpoint: string; detailBase: string; locale: string; icon?: LucideIcon };
const messages = { loading: 'Loading…', error: 'Unable to load this section. Please try again.', retry: 'Try again', empty: 'No content available yet.', open: 'View details', toman: 'Toman' };
const api = axios.create({ withCredentials: true, timeout: 10000, headers: { Accept: 'application/json' } });
export function useHomeSectionQuery(kind: SectionKind, endpoint: string, locale: string) {
  return useQuery({
    queryKey: ['home', kind, endpoint, locale],
    queryFn: async ({ signal }) => (await api.get<{ count: number; results: Item[] }>(endpoint, { signal })).data,
    staleTime: 60000,
    retry: 1,
  });
}
export function HomeSection({ kind, endpoint, detailBase, locale, icon: Icon }: SectionConfig) {
  const language = locale.startsWith('fa') ? 'fa' : 'en';
  const t = translateMessages(messages, language);
  const query = useHomeSectionQuery(kind, endpoint, locale);
  if (query.isPending) return <Loading>{t.loading}</Loading>;
  if (query.isError) return <RetryError message={t.error} onRetry={() => void query.refetch()} retryLabel={t.retry} />;
  if (!query.data.results.length) return <p>{t.empty}</p>;
  return <div className={kind === 'faqs' ? 'home-questions' : 'home-items'}>
    {query.data.results.map(item => {
      if ('question' in item) return <details key={item.id}><summary>{item.question}</summary><p className="px-4 pb-4">{item.answer}</p></details>;
      const description = 'short_description' in item ? item.short_description : '';
      const image = 'image' in item && item.image;
      const category = 'category' in item && item.category;
      const categoryName = category && ('title' in category ? category.title : category.name);
      return <article key={item.id} className="home-item">
        {(image || Icon) && <div className="home-item-art card-cover">
          {image ? <img src={image} alt="" loading="lazy" /> : Icon && <Icon size={28} className="card-icon" aria-hidden="true" />}
        </div>}
        <div className="flex min-w-0 flex-col items-start p-4 sm:p-5">
          {categoryName && <p className="card-badge mb-2 rounded-full px-2.5 py-1 text-xs font-medium">{categoryName}</p>}
          <h3 className="mb-2 text-lg font-bold [overflow-wrap:anywhere]" dir="auto">{item.title}</h3>
          {description && <p className="mb-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300" dir="auto">{description}</p>}
          {'price' in item && typeof item.price === 'number' && <p className="mb-1 text-sm font-bold">{formatLocalizedNumber(item.price, language)} {t.toman}</p>}
          <a className="site-button card-link home-item-link mt-auto" href={`${detailBase}${encodeURIComponent(item.slug)}/`}>{t.open}<span className="sr-only">: {item.title}</span></a>
        </div>
      </article>;
    })}
  </div>;
}
