import { useState } from 'react';
import { formatLocalizedNumber, productUrl } from '../../shared/catalog';
import { Loading, RetryError, ActionError } from '../../shared/ui/AsyncState';
import { useMutation, useQuery } from '@tanstack/react-query';
import { accountApi, allPages, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';

type Product = components['schemas']['Product'];
type Category = components['schemas']['ProductCategory'];
type Page = { results: Product[]; next: string | null; previous: string | null };
const messages = {
  fa: { title: 'دوره‌ها', search: 'جستجوی دوره', category: 'دسته‌بندی', all: 'همه', apply: 'جستجو', loading: 'در حال دریافت دوره‌ها…', retry: 'تلاش دوباره', empty: 'دوره‌ای پیدا نشد.', details: 'مشاهده دوره', add: 'افزودن به سبد', added: 'به سبد اضافه شد.', previous: 'قبلی', next: 'بعدی', toman: 'تومان' },
  en: { title: 'Courses', search: 'Search courses', category: 'Category', all: 'All', apply: 'Search', loading: 'Loading courses…', retry: 'Try again', empty: 'No courses found.', details: 'View course', add: 'Add to cart', added: 'Added to cart.', previous: 'Previous', next: 'Next', toman: 'Toman' },
};

export function ProductCatalog() {
  const language = (document.documentElement.lang || 'fa').startsWith('fa') ? 'fa' : 'en';
  const t = messages[language];
  const query = new URLSearchParams(location.search);
  const search = query.get('q') || '';
  const category = query.get('category') || '';
  const [selectedCategory, setSelectedCategory] = useState(category);
  const requestedPage = query.get('page') || '1';
  const page = /^[1-9]\d{0,6}$/.test(requestedPage) ? Number(requestedPage) : 1;
  const params = new URLSearchParams({ page_size: '9', page: String(page) });
  if (search) params.set('search', search);
  if (category) params.set('category_title', category);
  const categories = useQuery({ queryKey: ['catalog', 'categories'], queryFn: () => allPages<Category>('/api/v1/product-categories/?page_size=100'), retry: false });
  const products = useQuery({ queryKey: ['catalog', params.toString()], queryFn: async () => (await accountApi.get<Page>(`/api/v1/products/?${params}`)).data, retry: false });
  const cart = useMutation({ mutationFn: async (id: number) => {
    await accountApi.get('/api/v1/cart/');
    await accountApi.post('/api/v1/cart/', { product_id: id, quantity: 1 });
  } });
  function pageUrl(nextPage: number) {
    const next = new URLSearchParams();
    if (search) next.set('q', search);
    if (category) next.set('category', category);
    next.set('page', String(nextPage));
    return `?${next}`;
  }
  return <section className="mx-auto max-w-6xl px-4 py-12">
    <h1 className="mb-6 text-3xl font-bold">{t.title}</h1>
    <form method="get" className="mb-8 flex flex-wrap items-end gap-4">
      <label>{t.search}<input name="q" defaultValue={search} className="form-control" /></label>
      <label>{t.category}<select name="category" value={selectedCategory} onChange={event => setSelectedCategory(event.target.value)} className="form-select">
        <option value="">{t.all}</option>
        {categories.data?.map(item => <option value={item.title} key={item.id}>{item.title}</option>)}
      </select></label>
      <button type="submit">{t.apply}</button>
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
      <nav className="mt-8 flex gap-4" aria-label={language === 'fa' ? 'صفحه‌بندی' : 'Pagination'}>
        {products.data.previous && <a href={pageUrl(page - 1)}>{t.previous}</a>}
        <span aria-current="page">{formatLocalizedNumber(page, language)}</span>
        {products.data.next && <a href={pageUrl(page + 1)}>{t.next}</a>}
      </nav>
    </>}
  </section>;
}
