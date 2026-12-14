import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { formatMessage, translateMessages } from '../../shared/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { productUrl } from '../../shared/catalog';
import { Loading, RetryError, ActionError } from '../../shared/ui/AsyncState';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';

const messages = {
  loading: 'Loading cart…', retry: 'Try again', empty: 'Your cart is empty.', quantity: 'Quantity',
  total: 'Total:', currency: 'Toman', clear: 'Clear cart',
  checkout: 'Continue to checkout', browse: 'Browse courses', summary: 'Order summary', courses: 'Selected courses',
};
const card = 'rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900';
const primary = 'site-button inline-flex min-h-12 items-center justify-center gap-2 rounded-xl! border-0! bg-blue-800! px-4 font-semibold! text-white! hover:bg-blue-900! dark:bg-sky-300! dark:text-slate-950! dark:hover:bg-sky-200!';

export function Cart() {
  const locale = document.documentElement.lang || 'fa';
  const t = translateMessages(messages, locale.startsWith('fa') ? 'fa' : 'en');
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['cart'], queryFn: async () => (await accountApi.get<components['schemas']['Cart']>('/api/v1/cart/')).data, retry: false });
  const mutation = useMutation({ mutationFn: async ({ method, url, data }: { method: 'post' | 'delete'; url: string; data?: unknown }) => (await accountApi.request({ method, url, data })).data,
    onSuccess: data => client.setQueryData(['cart'], data) });
  const format = (value: number) => new Intl.NumberFormat(locale).format(value);
  if (query.isPending) return <div className={`${card} p-6`}><Loading>{t.loading}</Loading></div>;
  if (query.isError) return <div className={`${card} p-6`}>
    <RetryError message={errorMessage(query.error)} onRetry={() => void query.refetch()} retryLabel={t.retry} />
  </div>;
  const { items, total_price } = query.data;
  if (!items.length) return <div className={`${card} px-4 py-12 text-center`}>
    <div className="mx-auto mb-4! grid size-14 place-items-center rounded-2xl bg-blue-50 text-blue-800 dark:bg-slate-800 dark:text-sky-300">
      <ShoppingBag size={26} aria-hidden="true" />
    </div>
    <h2 className="mb-4 text-xl! font-bold!">{t.empty}</h2>
    <a className={primary} href="/courses/">{t.browse}<ArrowRight size={18} aria-hidden="true" className="rtl:rotate-180" /></a>
  </div>;
  return <div className="space-y-4">
    {mutation.isError && <ActionError>{errorMessage(mutation.error)}</ActionError>}
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section className={`${card} p-4 sm:p-6`} aria-labelledby="cart-items-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="cart-items-heading" className="m-0 text-lg! font-bold!">{t.courses}</h2>
          <button type="button" className="site-button min-h-11 px-2 text-sm text-slate-600! hover:text-red-800! dark:text-slate-300! dark:hover:text-red-200!"
            disabled={mutation.isPending} onClick={() => mutation.mutate({ method: 'delete', url: '/api/v1/cart/clear/' })}>
            {t.clear}
          </button>
        </div>
        <ul className="m-0 list-none divide-y divide-slate-200 p-0 dark:divide-slate-700">
          {items.map(({ product, quantity, total_price }) => <li key={product.id} className="flex gap-3 py-4 sm:gap-4">
            <img className="size-16 shrink-0 rounded-xl bg-slate-100 object-cover sm:size-20 dark:bg-slate-800" alt="" loading="lazy"
              src={product.image || '/static/images/default%20picture.webp'} width={80} height={80} />
            <div className="min-w-0 flex-1">
              <a className="break-words font-semibold no-underline! hover:underline!" href={productUrl(product.slug)}>{product.title}</a>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">{format(total_price)} {t.currency}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <span>{t.quantity}<span className="sr-only"> {product.title}</span></span>
                    <select className="site-field site-field-compact w-auto! rounded-lg!" value={quantity} disabled={mutation.isPending}
                      onChange={event => mutation.mutate({ method: 'post', url: '/api/v1/cart/', data: { product_id: product.id, quantity: Number(event.target.value) } })}>
                      {Array.from({ length: 30 }, (_, i) => <option key={i + 1} value={i + 1}>{format(i + 1)}</option>)}
                    </select>
                  </label>
                  <button type="button" className="site-button inline-flex size-11 items-center justify-center rounded-lg border-0! p-0! text-slate-600! hover:bg-red-50! hover:text-red-800! dark:text-slate-300! dark:hover:bg-red-950! dark:hover:text-red-200!"
                    aria-label={formatMessage('Remove {course}', { course: product.title })} disabled={mutation.isPending}
                    onClick={() => mutation.mutate({ method: 'delete', url: `/api/v1/cart/${product.id}/` })}>
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </li>)}
        </ul>
      </section>
      <aside className={`${card} p-5 lg:sticky lg:top-4`} aria-labelledby="cart-summary-heading">
        <h2 id="cart-summary-heading" className="mb-4 text-lg! font-bold!">{t.summary}</h2>
        <p className="mb-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-700" aria-live="polite">
          <span className="text-sm text-slate-600 dark:text-slate-300">{t.total}</span>
          <strong className="text-lg">{format(total_price)} {t.currency}</strong>
        </p>
        <a className={`${primary} w-full ${mutation.isPending ? 'opacity-70' : ''}`} href="/order/create/" aria-disabled={mutation.isPending || undefined}
          onClick={event => { if (mutation.isPending) event.preventDefault(); }}>
          {t.checkout}<ArrowRight size={18} aria-hidden="true" className="rtl:rotate-180" />
        </a>
        <a href="/courses/" className="mt-3 block text-center text-sm font-medium">{t.browse}</a>
      </aside>
    </div>
  </div>;
}
