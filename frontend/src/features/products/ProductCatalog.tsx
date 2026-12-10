import { translate, translateMessages } from '../../shared/i18n';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { formatLocalizedNumber, productUrl } from '../../shared/catalog';
import { Loading, RetryError, ActionError } from '../../shared/ui/AsyncState';
import { useMutation, useQuery } from '@tanstack/react-query';
import { accountApi, allPages, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';
import { SearchInput } from '../../shared/ui/SearchInput';
import { useDebouncedValue } from '../../shared/useDebouncedValue';

type Product = components['schemas']['Product'];
type Category = components['schemas']['ProductCategory'];
type Page = { results: Product[]; next: string | null; previous: string | null };
const messages = { title: 'Courses', search: 'Search courses', category: 'Category', all: 'All', apply: 'Search', loading: 'Loading courses…', retry: 'Try again', empty: 'No courses found.', details: 'View course', add: 'Add to cart', added: 'Added to cart.', previous: 'Previous', next: 'Next', toman: 'Toman' };

function catalogFilters() {
  const query = new URLSearchParams(location.search);
  const page = query.get('page') || '1';
  return { search: query.get('q') || '', category: query.get('category') || '', page: /^[1-9]\d{0,6}$/.test(page) ? Number(page) : 1 };
}

function filterQuery({ search, category, page }: ReturnType<typeof catalogFilters>, includeFirstPage = false) {
  const params = new URLSearchParams();
  if (search) params.set('q', search);
  if (category) params.set('category', category);
  if (includeFirstPage || page > 1) params.set('page', String(page));
  return params.size ? `?${params}` : '';
}

export function ProductCatalog() {
  const language = (document.documentElement.lang || 'fa').startsWith('fa') ? 'fa' : 'en';
  const t = translateMessages(messages, language);
  const [filters, setFilters] = useState(catalogFilters);
  const { search, category, page } = filters;
  const [input, setInput] = useState(search);
  const [selectedCategory, setSelectedCategory] = useState(category);
  const searchId = useId();
  const term = input.trim();
  const debounced = useDebouncedValue(term);

  useEffect(() => {
    function restoreFilters() {
      const restored = catalogFilters();
      setInput(restored.search);
      setSelectedCategory(restored.category);
      setFilters(restored);
    }
    window.addEventListener('popstate', restoreFilters);
    return () => window.removeEventListener('popstate', restoreFilters);
  }, []);

  useEffect(() => {
    if (debounced !== term || term === search.trim()) return;
    const next = { search: term, category, page: 1 };
    history.replaceState(null, '', location.pathname + filterQuery(next));
    setFilters(next);
  }, [category, debounced, search, term]);

  function submitFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = { search: term, category: selectedCategory, page: 1 };
    const path = location.pathname + filterQuery(next);
    if (path !== location.pathname + location.search) history.pushState(null, '', path);
    setFilters(next);
  }

  const params = new URLSearchParams({ page_size: '9', page: String(page) });
  if (search) params.set('search', search);
  if (category) params.set('category_title', category);
  const categories = useQuery({ queryKey: ['catalog', 'categories'], queryFn: () => allPages<Category>('/api/v1/product-categories/?page_size=100'), retry: false });
  const products = useQuery({ queryKey: ['catalog', params.toString()], queryFn: async ({ signal }) => (await accountApi.get<Page>(`/api/v1/products/?${params}`, { signal })).data, retry: false });
  const cart = useMutation({ mutationFn: async (id: number) => {
    await accountApi.get('/api/v1/cart/');
    await accountApi.post('/api/v1/cart/', { product_id: id, quantity: 1 });
  } });
  return <section className="mx-auto max-w-6xl px-4 py-12">
    <h1 className="mb-6 text-3xl font-bold">{t.title}</h1>
    <form method="get" role="search" aria-label={t.search} onSubmit={submitFilters} className="mb-8 flex flex-wrap items-end gap-3">
      <div className="w-full sm:min-w-64 sm:flex-1">
        <label htmlFor={searchId} className="mb-1 block">{t.search}</label>
        <SearchInput id={searchId} placeholder={t.search} value={input} onChange={event => setInput(event.target.value)} />
      </div>
      <label>{t.category}<select name="category" value={selectedCategory} onChange={event => setSelectedCategory(event.target.value)} className="form-select min-h-12">
        <option value="">{t.all}</option>
        {categories.data?.map(item => <option value={item.title} key={item.id}>{item.title}</option>)}
      </select></label>
      <button type="submit" className="min-h-12!">{t.apply}</button>
    </form>
    {categories.isError && <RetryError message={errorMessage(categories.error)} onRetry={() => void categories.refetch()} retryLabel={t.retry} />}
    {cart.isError && <ActionError>{errorMessage(cart.error)}</ActionError>}
    {cart.isSuccess && <p role="status">{t.added}</p>}
    {products.isPending ? <Loading>{t.loading}</Loading> : products.isError ? <RetryError message={errorMessage(products.error)} onRetry={() => void products.refetch()} retryLabel={t.retry} /> : <>
      {!products.data.results.length && <p>{t.empty}</p>}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {products.data.results.map(product => <article key={product.id} className="flex flex-col overflow-hidden rounded-lg border">
          <a href={productUrl(product.slug)}><img src={product.image || '/static/images/default%20picture.webp'} alt="" loading="lazy" className="h-48 w-full object-cover" /></a>
          <div className="flex grow flex-col gap-3 p-5"><h2 className="text-xl font-bold">{product.title}</h2><p>{product.short_description}</p><p>{formatLocalizedNumber(product.price ?? 0, language)} {t.toman}</p><a href={productUrl(product.slug)}>{t.details}<span className="sr-only">: {product.title}</span></a><button type="button" disabled={cart.isPending} onClick={() => cart.mutate(product.id)}>{t.add}<span className="sr-only">: {product.title}</span></button></div>
        </article>)}
      </div>
      <nav className="mt-8 flex gap-4" aria-label={translate('Pagination', language === 'fa')}>
        {products.data.previous && <a href={filterQuery({ ...filters, page: page - 1 }, true)}>{t.previous}</a>}
        <span aria-current="page">{formatLocalizedNumber(page, language)}</span>
        {products.data.next && <a href={filterQuery({ ...filters, page: page + 1 }, true)}>{t.next}</a>}
      </nav>
    </>}
  </section>;
}
