import { ArrowRight, CalendarDays, Download, UserRound } from 'lucide-react';
import { translate } from '../../shared/i18n';
import { useQuery } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import { ProductComments } from '../products/ProductComments';
import type { components } from '../../schema';

type Post = components['schemas']['Post'];
export function BlogDetail({ slug, authenticated, staff, author, pdf, pdfName }: { slug: string; authenticated: boolean; staff: boolean; author: string; pdf: string; pdfName: string }) {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const post = useQuery({ queryKey:['post', slug], queryFn:async () => (await accountApi.get<Post>(`/api/v1/posts/${encodeURIComponent(slug)}/`)).data, retry:false });
  if (post.isPending) return <Loading>{translate('Loading article…')}</Loading>;
  if (post.isError) return <RetryError message={errorMessage(post.error)} onRetry={() => void post.refetch()} retryLabel={translate('Try again')} />;
  const item = post.data;
  const date = new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en', { dateStyle: 'long' }).format(new Date(item.datetime_created));
  return <div className="card-blog mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
    <a href="/blog/" className="site-button mb-4 inline-flex min-h-11 items-center gap-2 rounded-xl! border border-slate-300! bg-white! px-4 text-sm font-semibold text-slate-700! no-underline! hover:bg-blue-50! dark:border-slate-700! dark:bg-slate-900! dark:text-slate-200!">
      <ArrowRight size={17} className="ltr:rotate-180" aria-hidden="true" />{translate('Article list')}
    </a>
    <article className="card-surface card-blog overflow-hidden rounded-3xl! border-slate-200! bg-white shadow-sm dark:border-slate-700! dark:bg-slate-900">
      <header className="card-cover p-6 text-white sm:p-10">
        {item.category?.name && <a href={`/blog/?${new URLSearchParams({ category: item.category.name })}`} className="site-button mb-4 inline-flex min-h-11 max-w-full items-center rounded-full! border border-white/30! bg-white/10! px-4 text-sm font-semibold text-white! no-underline! hover:bg-white/20!">
          <span className="break-all" dir="auto">{item.category.name}</span>
        </a>}
        <h1 className="mb-5 break-words text-3xl! leading-tight font-extrabold! sm:text-5xl!"><bdi>{item.title}</bdi></h1>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/30 pt-4 text-sm text-slate-100">
          {author && <span className="inline-flex max-w-full items-center gap-2"><UserRound size={17} className="card-icon shrink-0" aria-hidden="true" /><bdi className="break-all">{author}</bdi></span>}
          <time dateTime={item.datetime_created} className="inline-flex items-center gap-2"><CalendarDays size={17} className="card-icon" aria-hidden="true" />{date}</time>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-12">
        {staff && <div className="mb-5 flex flex-wrap gap-2">
          <a className="site-button site-button-outline min-h-11 rounded-xl!" href={`/blog/${item.id}/update/`}>{translate('Edit')}</a>
          <a className="site-button site-button-delete min-h-11 rounded-xl!" href={`/blog/${item.id}/delete/`}>{translate('Delete')}</a>
        </div>}
        {/* Article HTML is sanitized by the API. */}
        <div className="product-description overflow-x-auto break-words text-lg leading-relaxed text-slate-700 dark:text-slate-200" dangerouslySetInnerHTML={{ __html: item.text }} />
        {pdf && <div className="mt-8 border-t border-slate-200 pt-4 dark:border-slate-700">
          <a className="site-button card-action inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl! border-0! px-4 font-semibold no-underline!" href={pdf} target="_blank" rel="noopener noreferrer">
            <Download size={18} className="shrink-0" aria-hidden="true" /><span className="break-all" dir="auto">{pdfName || translate('Download PDF')}</span>
          </a>
        </div>}
      </div>
    </article>
    <div className="card-surface mt-6 rounded-3xl border border-slate-200 bg-white px-2 shadow-sm sm:px-6 dark:border-slate-700 dark:bg-slate-900">
      <ProductComments slug={slug} authenticated={authenticated} resource="posts" />
    </div>
  </div>;
}
