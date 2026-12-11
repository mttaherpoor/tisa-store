import { ArrowRight, CalendarDays, FileText, LayoutGrid } from 'lucide-react';
import { translate, translateMessages } from '../../shared/i18n';
import { useQuery } from '@tanstack/react-query';
import { accountApi, allPages, errorMessage } from '../../shared/api/account-api';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import type { components } from '../../schema';

type Post = components['schemas']['Post'];
type Category = components['schemas']['BlogCategory'];
type Page = { results: Post[]; count: number; previous: string | null; next: string | null };

const filterStyle = 'btn inline-flex min-h-11 max-w-full items-center gap-2 rounded-full! border border-slate-300! bg-white! px-4 text-sm font-semibold text-slate-700! no-underline! hover:border-blue-300! hover:bg-blue-50! aria-[current=page]:border-blue-800! aria-[current=page]:bg-blue-800! aria-[current=page]:text-white! dark:border-slate-700! dark:bg-slate-900! dark:text-slate-200! dark:hover:bg-slate-800! dark:aria-[current=page]:border-sky-300! dark:aria-[current=page]:bg-sky-300! dark:aria-[current=page]:text-slate-950!';

function ArticleCard({ post, dateFormat, readLabel }: { post: Post; dateFormat: Intl.DateTimeFormat; readLabel: string }) {
  const excerpt = (new DOMParser().parseFromString(post.text, 'text/html').body.textContent ?? '').trim();
  return <article className="card-blog flex min-w-0 flex-col overflow-hidden rounded-3xl! border-slate-200! bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-700! dark:bg-slate-900">
    <div aria-hidden="true" className="card-cover flex h-24 items-center justify-between px-6">
      <span className="grid size-12 place-items-center rounded-xl border border-white/30 bg-white/10"><FileText size={23} className="card-icon" /></span>
      <span className="h-px w-1/3 bg-white/30" />
    </div>
    <div className="flex grow flex-col items-start p-5 sm:p-6">
      <div className="flex w-full flex-wrap items-center justify-between gap-2 text-sm text-slate-600 dark:text-slate-300">
        <time dateTime={post.datetime_created} className="inline-flex items-center gap-1.5">
          <CalendarDays size={15} className="card-icon" aria-hidden="true" />{dateFormat.format(new Date(post.datetime_created))}
        </time>
        {post.category?.name && <span className="card-badge rounded-full px-3 py-1 text-xs font-medium" dir="auto">{post.category.name}</span>}
      </div>
      <h2 className="mb-2 mt-4 w-full break-words text-xl! font-bold!" dir="auto">{post.title}</h2>
      {excerpt && <p className="mb-5 line-clamp-3 w-full break-words leading-7 text-slate-600 dark:text-slate-300" dir="auto">
        {excerpt.length > 160 ? `${excerpt.slice(0, 160).trimEnd()}…` : excerpt}
      </p>}
      <div className="mt-auto w-full border-t border-slate-200 pt-4 dark:border-slate-700">
        <a className="btn inline-flex min-h-11 items-center gap-2 rounded-xl! border-0! bg-blue-800! px-4 text-sm font-semibold text-white! no-underline! hover:bg-blue-900! dark:bg-sky-300! dark:text-slate-950! dark:hover:bg-sky-200!" href={`/blog/${encodeURIComponent(post.slug)}/`}>
          {readLabel}<ArrowRight size={17} className="rtl:rotate-180" aria-hidden="true" /><span className="sr-only">: {post.title}</span>
        </a>
      </div>
    </div>
  </article>;
}

export function BlogList({ staff }: { staff: boolean }) {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const t = translateMessages({ title:'Posts', categories:'Categories', all:'All', create:'Create New Post', read:'Read More', empty:'No posts available yet.', loading:'Loading posts…', retry:'Try again', previous:'Previous', next:'Next' });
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
    return query.size ? `?${query}` : '/blog/';
  }
  const dateFormat = new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en', { dateStyle: 'long' });
  return <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="m-0 text-3xl! font-extrabold! sm:text-4xl!">{t.title}</h1>
      {staff && <a className="btn btn-outline-primary min-h-11 rounded-xl!" href="/blog/create/">{t.create}</a>}
    </div>
    <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
      <h2 className="mb-3 text-base! font-bold!">{t.categories}</h2>
      {categories.isPending ? <Loading>{t.loading}</Loading> : categories.isError ? <RetryError message={errorMessage(categories.error)} onRetry={() => void categories.refetch()} retryLabel={t.retry} /> :
        <nav className="flex flex-wrap gap-2" aria-label={t.categories}>
          <a className={filterStyle} href={listUrl('')} aria-current={!category ? 'page' : undefined}><LayoutGrid size={16} aria-hidden="true" />{t.all}</a>
          {categories.data.map(item => <a className={filterStyle} key={item.id} href={listUrl(item.name)} aria-current={category === item.name ? 'page' : undefined}><span className="break-all" dir="auto">{item.name}</span></a>)}
        </nav>}
    </div>
    {posts.isPending ? <Loading>{t.loading}</Loading> : posts.isError ? <RetryError message={errorMessage(posts.error)} onRetry={() => void posts.refetch()} retryLabel={t.retry} /> : <>
      {!posts.data.results.length && <p>{t.empty}</p>}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {posts.data.results.map(post => <ArticleCard key={post.id} post={post} dateFormat={dateFormat} readLabel={t.read} />)}
      </div>
      {(posts.data.previous || posts.data.next) && <nav className="mt-8 flex gap-4" aria-label={translate('Pagination')}>{posts.data.previous && <a href={listUrl(category, (page === 'last' ? Math.ceil(posts.data.count / 9) : page) - 1)}>{t.previous}</a>}<span aria-current="page">{page === 'last' ? Math.ceil(posts.data.count / 9) : page}</span>{posts.data.next && typeof page === 'number' && <a href={listUrl(category, page + 1)}>{t.next}</a>}</nav>}
    </>}
  </section>;
}
