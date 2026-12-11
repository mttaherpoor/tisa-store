import { ArrowRight, ChevronDown, GraduationCap, ShoppingCart } from 'lucide-react';
import { translate, translateMessages } from '../../shared/i18n';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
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
const primary = 'btn inline-flex min-h-11 items-center justify-center gap-2 rounded-xl! border-0! bg-blue-800! px-4 font-semibold text-white! no-underline! hover:bg-blue-900! dark:bg-sky-300! dark:text-slate-950! dark:hover:bg-sky-200!';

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
  const categoryId = useId();
  const categoryPicker = useRef<HTMLDetailsElement>(null);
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

  function closeCategoryPicker() {
    const picker = categoryPicker.current;
    if (picker) {
      picker.open = false;
      picker.querySelector('summary')?.focus();
    }
  }

  const params = new URLSearchParams({ page_size: '9', page: String(page) });
  if (search) params.set('search', search);
  if (category) params.set('category_title', category);
  const categories = useQuery({ queryKey: ['catalog', 'categories'], queryFn: () => allPages<Category>('/api/v1/course-categories/?page_size=100'), retry: false });
  const products = useQuery({ queryKey: ['catalog', params.toString()], queryFn: async ({ signal }) => (await accountApi.get<Page>(`/api/v1/courses/?${params}`, { signal })).data, retry: false });
  const cart = useMutation({ mutationFn: async (id: number) => {
    await accountApi.get('/api/v1/cart/');
    await accountApi.post('/api/v1/cart/', { product_id: id, quantity: 1 });
  } });
  return <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
    <h1 className="mb-6 text-3xl! font-extrabold! sm:text-4xl!">{t.title}</h1>
    <form method="get" role="search" aria-label={t.search} onSubmit={submitFilters} className="mb-7 grid grid-cols-1 items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,12rem)_auto] dark:border-slate-700 dark:bg-slate-900">
      <div className="min-w-0">
        <label htmlFor={searchId} className="mb-2 block text-sm font-bold">{t.search}</label>
        <SearchInput id={searchId} placeholder={t.search} value={input} onChange={event => setInput(event.target.value)} />
      </div>
      <div className="min-w-0">
        <span id={categoryId} className="mb-2 block text-sm font-bold">{t.category}</span>
        <details ref={categoryPicker} className="group relative border-0!" onKeyDown={event => {
          if (event.key === 'Escape' && event.currentTarget.open) closeCategoryPicker();
        }}>
          <summary aria-labelledby={categoryId} aria-describedby={`${categoryId}-value`} className="flex min-h-12 list-none items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3! py-2! font-normal dark:border-slate-600 dark:bg-slate-800">
            <span id={`${categoryId}-value`} className="min-w-0 truncate" dir="auto">{selectedCategory || t.all}</span>
            <ChevronDown size={17} className="shrink-0 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div role="group" aria-labelledby={categoryId} className="mt-2 grid max-h-56 gap-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 sm:absolute sm:inset-x-0 sm:z-20 sm:shadow-md dark:border-slate-700 dark:bg-slate-900">
            {[{ id: 0, title: '' }, ...(categories.data ?? [])].map(({ id, title }) =>
              <button key={id} type="button" aria-pressed={selectedCategory === title}
                className="btn min-h-11 min-w-0 rounded-lg! px-3 text-start! break-words text-slate-700! hover:bg-slate-100! aria-pressed:bg-blue-50! aria-pressed:text-blue-900! dark:text-slate-200! dark:hover:bg-slate-800! dark:aria-pressed:bg-slate-800! dark:aria-pressed:text-sky-200!"
                onClick={() => { setSelectedCategory(title); closeCategoryPicker(); }}>
                <bdi>{title || t.all}</bdi>
              </button>)}
          </div>
        </details>
      </div>
      <button type="submit" className={`${primary} min-h-12!`}>{t.apply}</button>
    </form>
    {categories.isError && <RetryError message={errorMessage(categories.error)} onRetry={() => void categories.refetch()} retryLabel={t.retry} />}
    {cart.isError && <ActionError>{errorMessage(cart.error)}</ActionError>}
    {cart.isSuccess && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">{t.added}</p>}
    {products.isPending ? <Loading>{t.loading}</Loading> : products.isError ? <RetryError message={errorMessage(products.error)} onRetry={() => void products.refetch()} retryLabel={t.retry} /> : <>
      {!products.data.results.length && <p className="rounded-2xl border border-slate-200 bg-white px-4 py-10 text-center dark:border-slate-700 dark:bg-slate-900">{t.empty}</p>}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {products.data.results.map(product => <article key={product.id} className="card-course flex min-w-0 flex-col overflow-hidden rounded-3xl! border-slate-200! bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-700! dark:bg-slate-900">
          {product.image
            ? <img src={product.image} alt="" loading="lazy" className="h-28 w-full object-cover sm:h-40" />
            : <div aria-hidden="true" className="card-cover grid h-28 place-items-center sm:h-40">
              <span className="grid size-12 place-items-center rounded-2xl border border-white/30 bg-white/10 sm:size-16"><GraduationCap className="card-icon size-7 sm:size-9" /></span>
            </div>}
          <div className="flex grow flex-col items-start p-4 sm:p-6">
            {product.category?.title && <span className="mb-3 card-badge rounded-full px-3 py-1 text-xs font-medium" dir="auto">{product.category.title}</span>}
            <h2 className="mb-2 w-full break-words text-xl! font-bold!" dir="auto">{product.title}</h2>
            {product.short_description && <p className="mb-3 line-clamp-2 w-full break-words leading-7 text-slate-600 sm:mb-5 sm:line-clamp-3 dark:text-slate-300" dir="auto">{product.short_description}</p>}
            <div className="mt-auto w-full border-t border-slate-200 pt-4 dark:border-slate-700">
              <p className="mb-3 text-lg font-bold">{formatLocalizedNumber(product.price ?? 0, language)} <span className="text-sm font-medium">{t.toman}</span></p>
              <div className="flex flex-wrap gap-2">
                <a className="btn inline-flex min-h-11 flex-auto items-center justify-center gap-2 rounded-xl! border border-slate-300! px-3 text-sm font-semibold whitespace-nowrap text-blue-900! no-underline! hover:bg-blue-50! dark:border-slate-700! dark:text-sky-200! dark:hover:bg-slate-800!" href={productUrl(product.slug)}>
                  <span>{t.details}</span><ArrowRight size={16} className="shrink-0 rtl:rotate-180" aria-hidden="true" /><span className="sr-only">: {product.title}</span>
                </a>
                <button className={`${primary} flex-auto text-sm whitespace-nowrap`} type="button" disabled={cart.isPending} onClick={() => cart.mutate(product.id)}>
                  <ShoppingCart size={16} className="shrink-0" aria-hidden="true" /><span>{t.add}</span><span className="sr-only">: {product.title}</span>
                </button>
              </div>
            </div>
          </div>
        </article>)}
      </div>
      {(products.data.previous || products.data.next) && <nav className="mt-8 flex items-center justify-center gap-3" aria-label={translate('Pagination', language === 'fa')}>
        {products.data.previous && <a className="btn btn-outline-primary min-h-11 rounded-xl!" href={filterQuery({ ...filters, page: page - 1 }, true)}>{t.previous}</a>}
        <span className="grid size-11 place-items-center rounded-xl bg-blue-50 font-semibold text-blue-900 dark:bg-slate-800 dark:text-sky-200" aria-current="page">{formatLocalizedNumber(page, language)}</span>
        {products.data.next && <a className="btn btn-outline-primary min-h-11 rounded-xl!" href={filterQuery({ ...filters, page: page + 1 }, true)}>{t.next}</a>}
      </nav>}
    </>}
  </section>;
}
