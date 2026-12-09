import { useQuery } from '@tanstack/react-query';
import { accountApi, allPages, errorMessage } from '../../shared/api/account-api';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import type { components } from '../../schema';

type Post = components['schemas']['Post'];
type Category = components['schemas']['BlogCategory'];
type Page = { results: Post[]; count: number; previous: string | null; next: string | null };
export function BlogList({ staff }: { staff: boolean }) {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const t = fa ? { title:'مقاله‌ها', categories:'دسته‌بندی‌ها', all:'همه', create:'ایجاد مقاله', read:'ادامه مطلب', empty:'هنوز مقاله‌ای وجود ندارد.', loading:'در حال دریافت مقاله‌ها…', retry:'تلاش دوباره', previous:'قبلی', next:'بعدی' } : { title:'Posts', categories:'Categories', all:'All', create:'Create New Post', read:'Read More', empty:'No posts available yet.', loading:'Loading posts…', retry:'Try again', previous:'Previous', next:'Next' };
  const params = new URLSearchParams(location.search);
  const category = params.get('category') || '';
  const free = params.get('free_resources') === 'true';
  const requested = params.get('page') || '1';
  const page = requested === 'last' ? 'last' : /^[1-9]\d{0,6}$/.test(requested) ? Number(requested) : 1;
  const apiParams = new URLSearchParams({ page_size:'9', page:String(page), site_order:'true' });
  if (category) apiParams.set('category_name', category);
  if (free) apiParams.set('free_resources', 'true');
  const posts = useQuery({ queryKey:['blog-list', apiParams.toString()], queryFn:async () => (await accountApi.get<Page>(`/api/v1/posts/?${apiParams}`)).data, retry:false });
  const categories = useQuery({ queryKey:['blog-categories'], queryFn:() => allPages<Category>('/api/v1/blog-categories/?page_size=100'), retry:false });
  function listUrl(selected: string, pageNumber?: number) {
    const query = new URLSearchParams();
    if (selected) query.set('category', selected);
    if (free) query.set('free_resources', 'true');
    if (pageNumber) query.set('page', String(pageNumber));
    return query.size ? `?${query}` : '/api/v1/site/blog/';
  }
  return <section className="mx-auto max-w-6xl px-4 py-12"><h1 className="mb-6 text-3xl font-bold">{t.title}</h1>
    {staff && <p><a href="/api/v1/site/blog/create/">{t.create}</a></p>}
    <h2 className="mt-6 text-xl font-bold">{t.categories}</h2>
    {categories.isPending ? <Loading>{t.loading}</Loading> : categories.isError ? <RetryError message={errorMessage(categories.error)} onRetry={() => void categories.refetch()} retryLabel={t.retry} /> : <nav className="my-4 flex flex-wrap gap-4" aria-label={t.categories}><a href={listUrl('')}>{t.all}</a>{categories.data.map(item => <a key={item.id} href={listUrl(item.name)} aria-current={category === item.name ? 'page' : undefined}>{item.name}</a>)}</nav>}
    {posts.isPending ? <Loading>{t.loading}</Loading> : posts.isError ? <RetryError message={errorMessage(posts.error)} onRetry={() => void posts.refetch()} retryLabel={t.retry} /> : <>
      {!posts.data.results.length && <p>{t.empty}</p>}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">{posts.data.results.map(post => <article key={post.id} className="rounded-lg border p-5"><time dateTime={post.datetime_created}>{new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en', { dateStyle:'long' }).format(new Date(post.datetime_created))}</time><h2 className="my-4 text-xl font-bold">{post.title}</h2><p>{new DOMParser().parseFromString(post.text, 'text/html').body.textContent?.slice(0, 160)}</p><a href={`/api/v1/site/blog/${encodeURIComponent(post.slug)}/`}>{t.read}<span className="sr-only">: {post.title}</span></a></article>)}</div>
      {(posts.data.previous || posts.data.next) && <nav className="mt-8 flex gap-4" aria-label={fa ? 'صفحه‌بندی' : 'Pagination'}>{posts.data.previous && <a href={listUrl(category, (page === 'last' ? Math.ceil(posts.data.count / 9) : page) - 1)}>{t.previous}</a>}<span aria-current="page">{page === 'last' ? Math.ceil(posts.data.count / 9) : page}</span>{posts.data.next && typeof page === 'number' && <a href={listUrl(category, page + 1)}>{t.next}</a>}</nav>}
    </>}
  </section>;
}
