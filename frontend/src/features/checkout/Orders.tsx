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
  if (files.isPending) return <Loading>در حال دریافت فایل‌ها…</Loading>;
  if (files.isError) return <RetryError message={errorMessage(files.error)} onRetry={() => void files.refetch()} retryLabel="تلاش دوباره" />;
  return <DownloadFiles files={files.data} />;
}

export function Orders() {
  const [opened, setOpened] = useState<number | null>(null);
  const orders = useQuery({ queryKey: ['orders'], queryFn: () => allPages<S['Order']>('/api/v1/orders/'), retry: false });
  const format = (value: number) => new Intl.NumberFormat('fa').format(value);
  if (orders.isPending) return <Loading>در حال دریافت سفارش‌ها…</Loading>;
  if (orders.isError) return <RetryError message={errorMessage(orders.error)} onRetry={() => void orders.refetch()} retryLabel="تلاش دوباره" />;
  return <div className="space-y-4"><h2 className="text-xl font-bold">سفارش‌های من</h2><button onClick={() => void orders.refetch()}>به‌روزرسانی وضعیت پرداخت</button>
    {!orders.data.length && <p>هنوز سفارشی ثبت نشده است.</p>}
    {orders.data.map(order => <article key={order.id} className="space-y-4 p-4"><h3 className="text-lg">سفارش {format(order.id)}</h3><p>{order.is_paid ? 'پرداخت‌شده' : 'در انتظار پرداخت'} · {format(order.total_price)} تومان</p><p>{new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' }).format(new Date(order.datetime_created))}</p>
      {order.items.map(item => <p key={item.id}>{item.title} × {format(item.quantity)} · {format(item.price)} تومان</p>)}
      {order.is_paid ? <><button aria-expanded={opened === order.id} onClick={() => setOpened(opened === order.id ? null : order.id)}>فایل‌های سفارش {format(order.id)}</button>{opened === order.id && <Files orderId={order.id} />}</> : <PayButton orderId={order.id} />}
    </article>)}
  </div>;
}
