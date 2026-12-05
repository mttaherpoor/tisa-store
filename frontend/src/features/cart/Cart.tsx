import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { productUrl } from '../../shared/catalog';
import { Loading, RetryError, ActionError } from '../../shared/ui/AsyncState';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';

const messages = {
  fa: { loading: 'در حال دریافت سبد…', retry: 'تلاش دوباره', empty: 'سبد خرید خالی است.', quantity: 'تعداد', remove: 'حذف', total: 'مجموع:', currency: 'تومان', clear: 'پاک‌کردن سبد', checkout: 'ادامه خرید', browse: 'مشاهده دوره‌ها' },
  en: { loading: 'Loading cart…', retry: 'Try again', empty: 'Your cart is empty.', quantity: 'Quantity', remove: 'Remove', total: 'Total:', currency: 'Toman', clear: 'Clear cart', checkout: 'Continue to checkout', browse: 'Browse courses' },
};

export function Cart() {
  const locale = document.documentElement.lang || 'fa';
  const t = messages[locale.startsWith('fa') ? 'fa' : 'en'];
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['cart'], queryFn: async () => (await accountApi.get<components['schemas']['Cart']>('/api/v1/cart/')).data, retry: false });
  const mutation = useMutation({ mutationFn: async ({ method, url, data }: { method: 'post' | 'delete'; url: string; data?: unknown }) => (await accountApi.request({ method, url, data })).data,
    onSuccess: data => client.setQueryData(['cart'], data) });
  const format = (value: number) => new Intl.NumberFormat(locale).format(value);
  if (query.isPending) return <Loading>{t.loading}</Loading>;
  if (query.isError) return <RetryError message={errorMessage(query.error)} onRetry={() => void query.refetch()} retryLabel={t.retry} />;
  return <div className="space-y-4">
    {mutation.isError && <ActionError>{errorMessage(mutation.error)}</ActionError>}
    {!query.data.items.length && <p>{t.empty}</p>}
    {query.data.items.map(item => <article key={item.product.id} className="flex flex-wrap items-center gap-4 p-4">
      <a className="font-semibold" href={productUrl(item.product.slug)}>{item.product.title}</a>
      <label>{t.quantity} {item.product.title}<select className="form-select" value={item.quantity} disabled={mutation.isPending} onChange={event => mutation.mutate({ method: 'post', url: '/api/v1/cart/', data: { product_id: item.product.id, quantity: Number(event.target.value) } })}>{Array.from({ length: 30 }, (_, i) => <option key={i + 1} value={i + 1}>{format(i + 1)}</option>)}</select></label>
      <span>{format(item.total_price)} {t.currency}</span>
      <button disabled={mutation.isPending} onClick={() => mutation.mutate({ method: 'delete', url: `/api/v1/cart/${item.product.id}/` })}>{t.remove} {item.product.title}</button>
    </article>)}
    <p className="text-lg font-bold" aria-live="polite">{t.total} {format(query.data.total_price)} {t.currency}</p>
    {!!query.data.items.length && <div className="flex flex-wrap items-center gap-4"><button disabled={mutation.isPending} onClick={() => mutation.mutate({ method: 'delete', url: '/api/v1/cart/clear/' })}>{t.clear}</button><a className="btn btn-success" href="/api/v1/site/order/create/">{t.checkout}</a></div>}
    <a href="/api/v1/site/products/">{t.browse}</a>
  </div>;
}
