import { translateMessages } from '../../shared/i18n';
import axios from 'axios';
import { formatLocalizedNumber } from '../../shared/catalog';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import { useQuery } from '@tanstack/react-query';
import type { components } from '../../schema';

type Schemas = components['schemas'];
type Item = Schemas['Product'] | Schemas['Post'] | Schemas['Path'] | Schemas['FAQ'];
export type SectionKind = 'products' | 'posts' | 'learning-paths' | 'faqs';
export type SectionConfig = { kind: SectionKind; endpoint: string; detailBase: string; locale: string };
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
export function HomeSection({ kind, endpoint, detailBase, locale }: SectionConfig) {
  const language = locale.startsWith('fa') ? 'fa' : 'en';
  const t = translateMessages(messages, language);
  const query = useHomeSectionQuery(kind, endpoint, locale);
  if (query.isPending) return <Loading>{t.loading}</Loading>;
  if (query.isError) return <RetryError message={t.error} onRetry={() => void query.refetch()} retryLabel={t.retry} />;
  if (!query.data.results.length) return <p>{t.empty}</p>;
  return <div className={kind === 'faqs' ? '' : 'grid grid-cols-1 gap-6 md:grid-cols-3'}>
    {query.data.results.map(item => {
      if ('question' in item) return <details key={item.id}><summary>{item.question}</summary><p className="px-4 pb-4">{item.answer}</p></details>;
      const description = 'short_description' in item ? item.short_description : '';
      return <article key={item.id} className="flex flex-col">
        {'image' in item && item.image && <img src={item.image} alt="" loading="lazy" className="h-48 w-full object-cover" />}
        <div className="flex grow flex-col gap-4 p-6">
          <h3 className="text-xl font-bold">{item.title}</h3>
          {description && <p>{description}</p>}
          {'price' in item && typeof item.price === 'number' && <p>{formatLocalizedNumber(item.price, language)} {t.toman}</p>}
          <a className="mt-auto inline-flex min-h-11 items-center font-semibold" href={`${detailBase}${encodeURIComponent(item.slug)}/`}>{t.open}<span className="sr-only">: {item.title}</span></a>
        </div>
      </article>;
    })}
  </div>;
}
