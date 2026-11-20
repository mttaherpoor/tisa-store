import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { accountApi, errorMessage } from './account-api';
import type { components } from './schema';
export function Cart() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['cart'], queryFn: async () => (await accountApi.get<components['schemas']['Cart']>('/api/v1/cart/')).data, retry: false });
  const mutation = useMutation({ mutationFn: async ({ method, url, data }: { method: 'post' | 'delete'; url: string; data?: unknown }) => (await accountApi.request({ method, url, data })).data,
    onSuccess: data => client.setQueryData(['cart'], data) });
  const format = (value: number) => new Intl.NumberFormat(document.documentElement.lang || 'fa').format(value);
  if (query.isPending) return <p role="status">در حال دریافت سبد…</p>;
  if (query.isError) return <div role="alert"><p>{errorMessage(query.error)}</p><button onClick={() => void query.refetch()}>تلاش دوباره</button></div>;
  return <div className="space-y-4">
    {mutation.isError && <p role="alert">{errorMessage(mutation.error)}</p>}
    {!query.data.items.length && <p>سبد خرید خالی است.</p>}
    {query.data.items.map(item => <article key={item.product.id} className="flex flex-wrap items-center gap-4 p-4">
      <a href={`/products/${encodeURIComponent(item.product.slug)}/`}>{item.product.title}</a>
      <label>تعداد {item.product.title}<select className="form-select" value={item.quantity} disabled={mutation.isPending} onChange={event => mutation.mutate({ method: 'post', url: '/api/v1/cart/', data: { product_id: item.product.id, quantity: Number(event.target.value) } })}>{Array.from({ length: 30 }, (_, i) => <option key={i + 1} value={i + 1}>{format(i + 1)}</option>)}</select></label>
      <span>{format(item.total_price)} تومان</span>
      <button disabled={mutation.isPending} onClick={() => mutation.mutate({ method: 'delete', url: `/api/v1/cart/${item.product.id}/` })}>حذف {item.product.title}</button>
    </article>)}
    <p aria-live="polite">مجموع: {format(query.data.total_price)} تومان</p>
    {!!query.data.items.length && <><button disabled={mutation.isPending} onClick={() => mutation.mutate({ method: 'delete', url: '/api/v1/cart/clear/' })}>پاک‌کردن سبد</button><a className="btn btn-success" href="/order/create/">ادامه خرید</a></>}
    <a href="/products/">مشاهده دوره‌ها</a>
  </div>;
}
