import { ArrowLeft, BookOpen, ChevronLeft, Layers } from 'lucide-react';
import { translateMessages } from '../../shared/i18n';
import { useQuery } from '@tanstack/react-query';
import { formatLocalizedNumber } from '../../shared/catalog';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';
import { ProductActions } from './ProductActions';
import { ProductComments } from './ProductComments';

type Product = components['schemas']['Product'];
const messages = { loading: 'Loading course…', retry: 'Try again', course: 'Online course', about: 'About this course', toman: 'Toman', academy: 'Academy', price: 'Course price', details: 'Course details', explore: 'Explore courses' };

export function ProductDetail({ slug, authenticated }: { slug: string; authenticated: boolean }) {
  const language = (document.documentElement.lang || 'fa').startsWith('fa') ? 'fa' : 'en';
  const t = translateMessages(messages, language);
  const product = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => (await accountApi.get<Product>(`/api/v1/courses/${encodeURIComponent(slug)}/`)).data,
    retry: false,
  });
  if (product.isPending) return <Loading>{t.loading}</Loading>;
  if (product.isError) return <RetryError message={errorMessage(product.error)} onRetry={() => void product.refetch()} retryLabel={t.retry} />;
  const item = product.data;
  return <div className="course-detail bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
    <div className="mx-auto max-w-6xl px-4 pb-14 pt-8 sm:px-6 lg:pt-12">
      <nav aria-label={t.academy} className="mb-8 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <a href="/courses/" className="font-medium text-inherit! no-underline! hover:underline!">{t.academy}</a>
        <ChevronLeft size={16} aria-hidden="true" className="rtl:rotate-0 ltr:rotate-180" />
        <span className="truncate" aria-current="page">{item.title}</span>
      </nav>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
        <div className="min-w-0">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 dark:bg-slate-800 dark:text-sky-300">
            <BookOpen size={17} aria-hidden="true" />{t.course}
          </div>
          <h1 className="mb-5 text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">{item.title}</h1>
          {item.short_description && <p className="mb-8 max-w-3xl text-lg leading-8 text-slate-600 dark:text-slate-300">{item.short_description}</p>}
          {item.category?.title && <div className="mb-8 inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><Layers size={17} aria-hidden="true" />{item.category.title}</div>}
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            <img src={item.image || '/static/images/default%20picture.webp'} alt={item.title} className="aspect-video w-full object-cover" />
          </div>
          <section aria-labelledby="course-about" className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-700 dark:bg-slate-900">
            <p className="mb-2 text-sm font-semibold text-blue-700 dark:text-sky-300">{t.details}</p>
            <h2 id="course-about" className="mb-6 text-2xl font-bold">{t.about}</h2>
            {/* The product API sanitizes rich text before returning it. */}
            <div className="product-description leading-8 text-slate-700 dark:text-slate-300" dangerouslySetInnerHTML={{ __html: item.description }} />
          </section>
        </div>
        <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50 lg:sticky lg:top-6 dark:border-slate-700 dark:bg-slate-900 dark:shadow-none">
          <p className="mb-2 text-sm font-medium text-slate-500 dark:text-slate-400">{t.price}</p>
          <p className="mb-6 text-3xl font-extrabold">{formatLocalizedNumber(item.price ?? 0, language)} <span className="text-base font-medium">{t.toman}</span></p>
          <ProductActions productId={item.id} />
          <a href="/courses/" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-700! no-underline! hover:underline! dark:text-sky-300!">{t.explore}<ArrowLeft size={16} aria-hidden="true" className="ltr:rotate-180" /></a>
        </aside>
      </div>
      <div className="mt-10 rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <ProductComments slug={slug} authenticated={authenticated} />
      </div>
    </div>
  </div>;
}
