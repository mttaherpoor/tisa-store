import { useQuery } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import { ProductComments } from '../products/ProductComments';
import type { components } from '../../schema';

type Post = components['schemas']['Post'];
export function BlogDetail({ slug, authenticated, staff, author, pdf, pdfName }: { slug: string; authenticated: boolean; staff: boolean; author: string; pdf: string; pdfName: string }) {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  const post = useQuery({ queryKey:['post', slug], queryFn:async () => (await accountApi.get<Post>(`/api/v1/posts/${encodeURIComponent(slug)}/`)).data, retry:false });
  if (post.isPending) return <Loading>{fa ? 'در حال دریافت مقاله…' : 'Loading article…'}</Loading>;
  if (post.isError) return <RetryError message={errorMessage(post.error)} onRetry={() => void post.refetch()} retryLabel={fa ? 'تلاش دوباره' : 'Try again'} />;
  const item = post.data;
  return <><article className="mx-auto max-w-5xl px-4 py-12"><h1 className="text-3xl font-bold">{item.title}</h1><p className="my-4">{fa ? 'نویسنده' : 'By'}: {author} · <time dateTime={item.datetime_created}>{new Intl.DateTimeFormat(fa ? 'fa-IR' : 'en', {dateStyle:'long'}).format(new Date(item.datetime_created))}</time></p>
    {staff && <p className="flex gap-4"><a href={`/api/v1/site/blog/${item.id}/update/`}>{fa ? 'ویرایش' : 'Edit'}</a><a href={`/api/v1/site/blog/${item.id}/delete/`}>{fa ? 'حذف' : 'Delete'}</a></p>}
    {/* Article HTML is sanitized by the API. */}
    <div className="product-description my-8" dangerouslySetInnerHTML={{__html:item.text}} />
    {pdf && <a href={pdf} target="_blank" rel="noopener noreferrer">{pdfName || (fa ? 'دانلود PDF' : 'Download PDF')}</a>}
  </article><ProductComments slug={slug} authenticated={authenticated} resource="posts" /></>;
}
