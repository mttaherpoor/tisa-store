import { Package, RefreshCw } from 'lucide-react';
import { storefrontLocale, translate } from '../../shared/i18n';
import { useState } from 'react';
import { Loading, RetryError } from '../../shared/ui/AsyncState';
import { useQuery } from '@tanstack/react-query';
import { accountApi, allPages, errorMessage } from '../../shared/api/account-api';
import { PayButton } from './PayButton';
import { DownloadFiles, type PurchasedFile } from './DownloadFiles';
import type { components } from '../../schema';
type S = components['schemas'];
function Files({ orderId }: { orderId: number }) {
  const files = useQuery({ queryKey: ['order-files', orderId], queryFn: async () => (await accountApi.get<PurchasedFile[]>(`/api/v1/orders/${orderId}/files/`)).data, retry: false });
  if (files.isPending) return <Loading>{translate('Loading files…')}</Loading>;
  if (files.isError) return <RetryError message={errorMessage(files.error)} onRetry={() => void files.refetch()} retryLabel={translate('Try again')} />;
  return <DownloadFiles files={files.data} />;
}

export function Orders() {
  const [opened, setOpened] = useState<number | null>(null);
  const orders = useQuery({ queryKey: ['orders'], queryFn: () => allPages<S['Order']>('/api/v1/orders/'), retry: false });
  const locale = storefrontLocale();
  const format = (value: number) => new Intl.NumberFormat(locale).format(value);
  if (orders.isPending) return <Loading>{translate('Loading orders…')}</Loading>;
  if (orders.isError) return <RetryError message={errorMessage(orders.error)} onRetry={() => void orders.refetch()} retryLabel={translate('Try again')} />;
  return <section className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="m-0 text-xl font-bold">{translate('My orders')}</h2>
      <button type="button" className="site-button account-action" disabled={orders.isFetching} onClick={() => void orders.refetch()}>
        <RefreshCw size={17} aria-hidden="true" />{translate('Refresh payment status')}
      </button>
    </div>
    {!orders.data.length && <div className="account-empty">
      <span className="account-icon"><Package size={22} aria-hidden="true" /></span>
      <p className="account-muted m-0">{translate('You have not placed any orders yet.')}</p>
      <a href="/courses/" className="site-button account-action">{translate('Browse courses')}</a>
    </div>}
    {orders.data.map(order => <article key={order.id} className="account-box space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="mb-1 text-lg font-bold">{translate('Order')}{' '}{format(order.id)}</h3>
          <p className="account-muted m-0">{new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(order.datetime_created))}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${order.is_paid ? 'bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-200' : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'}`}>
          {order.is_paid ? translate('Paid') : translate('Awaiting payment')}
        </span>
      </div>
      <ul className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-700 dark:border-slate-700">
        {order.items.map(item => <li key={item.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
          <span dir="auto">{item.title} × {format(item.quantity)}</span>
          <span>{format(item.price)}{' '}{translate('Toman')}</span>
        </li>)}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <strong>{format(order.total_price)}{' '}{translate('Toman')}</strong>
        {order.is_paid ? <button className="site-button account-action" aria-expanded={opened === order.id} onClick={() => setOpened(opened === order.id ? null : order.id)}>{translate('Files for order')}{' '}{format(order.id)}</button> : <PayButton orderId={order.id} />}
      </div>
      {order.is_paid && opened === order.id && <Files orderId={order.id} />}
    </article>)}
  </section>;
}
