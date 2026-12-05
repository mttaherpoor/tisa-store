import { useQuery } from '@tanstack/react-query';
import { formatLocalizedNumber } from '../../shared/catalog';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';
import { ProductActions } from './ProductActions';
import { ProductComments } from './ProductComments';

type Product = components['schemas']['Product'];
const messages = {
  fa: { loading: 'در حال دریافت دوره…', retry: 'تلاش دوباره', course: 'دوره آنلاین', about: 'درباره این دوره', toman: 'تومان' },
  en: { loading: 'Loading course…', retry: 'Try again', course: 'Online course', about: 'About this course', toman: 'Toman' },
};

export function ProductDetail({ slug, authenticated }: { slug: string; authenticated: boolean }) {
  const language = (document.documentElement.lang || 'fa').startsWith('fa') ? 'fa' : 'en';
  const t = messages[language];
  const product = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => (await accountApi.get<Product>(`/api/v1/products/${encodeURIComponent(slug)}/`)).data,
    retry: false,
  });
  if (product.isPending) return <Loading>{t.loading}</Loading>;
  if (product.isError) return <RetryError message={errorMessage(product.error)} onRetry={() => void product.refetch()} retryLabel={t.retry} />;
  const item = product.data;
  return <>
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-2">
      <div><p>{t.course}</p><h1 className="my-4 text-4xl font-bold">{item.title}</h1><p>{item.short_description}</p></div>
      <img src={item.image || '/static/images/default%20picture.webp'} alt={item.title} className="w-full rounded-lg object-cover" />
    </section>
    <section className="mx-auto max-w-5xl px-4 py-8">
      <p className="text-2xl font-bold">{formatLocalizedNumber(item.price ?? 0, language)} {t.toman}</p>
      <ProductActions productId={item.id} />
    </section>
    <section className="mx-auto max-w-5xl px-4 py-8">
      <h2 className="mb-4 text-2xl font-bold">{t.about}</h2>
      {/* The product API sanitizes rich text, including legacy content, before returning it. */}
      <div className="product-description" dangerouslySetInnerHTML={{ __html: item.description }} />
    </section>
    <ProductComments slug={slug} authenticated={authenticated} />
  </>;
}
