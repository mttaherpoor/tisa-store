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
  return <div className="space-y-4"><h2 className="text-xl font-bold">{translate('My orders')}</h2><button onClick={() => void orders.refetch()}>{translate('Refresh payment status')}</button>
    {!orders.data.length && <p>{translate('You have not placed any orders yet.')}</p>}
    {orders.data.map(order => <article key={order.id} className="space-y-4 p-4"><h3 className="text-lg">{translate('Order')}{' '}{format(order.id)}</h3><p>{order.is_paid ? translate('Paid') : translate('Awaiting payment')} · {format(order.total_price)}{' '}{translate('Toman')}</p><p>{new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(order.datetime_created))}</p>
      {order.items.map(item => <p key={item.id}>{item.title} × {format(item.quantity)} · {format(item.price)}{' '}{translate('Toman')}</p>)}
      {order.is_paid ? <><button aria-expanded={opened === order.id} onClick={() => setOpened(opened === order.id ? null : order.id)}>{translate('Files for order')}{' '}{format(order.id)}</button>{opened === order.id && <Files orderId={order.id} />}</> : <PayButton orderId={order.id} />}
    </article>)}
  </div>;
}
