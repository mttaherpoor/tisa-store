import { useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';
type S = components['schemas'];
export function PayButton({ orderId }: { orderId: number }) {
  const pay = useMutation({ retry: false, mutationFn: async () => {
    await accountApi.get('/api/v1/me/');
    return (await accountApi.post<S['PaymentStart']>(`/api/v1/orders/${orderId}/pay/`)).data;
  }, onSuccess: data => { window.location.assign(data.payment_url); } });
  return <><button type="button" disabled={pay.isPending} onClick={() => pay.mutate()}>{pay.isPending ? 'در حال اتصال…' : 'پرداخت با زرین‌پال'}</button>{pay.isError && <p role="alert">{errorMessage(pay.error)}</p>}</>;
}
type CheckoutDraft = { values: Record<string, string>; errors: string[] };

export function Checkout({ draft }: { draft?: CheckoutDraft }) {
  const cart = useQuery({ queryKey: ['cart'], queryFn: async () => (await accountApi.get<S['Cart']>('/api/v1/cart/')).data, retry: false });
  const profile = useQuery({ queryKey: ['account', 'profile'], queryFn: async () => (await accountApi.get<S['Profile']>('/api/v1/me/')).data, retry: false });
  const [order, setOrder] = useState<S['Order'] | null>(null);
  const [savedOrderId, setSavedOrderId] = useState(() => {
    const value = sessionStorage.getItem('tisa-checkout-order-id');
    return value && /^[1-9]\d*$/.test(value) ? value : null;
  });
  const savedOrder = useQuery({
    queryKey: ['checkout', 'order', savedOrderId],
    queryFn: async () => (await accountApi.get<S['Order']>(`/api/v1/orders/${savedOrderId}/`)).data,
    enabled: savedOrderId !== null,
    retry: false,
  });
  const checkout = useMutation({ retry: false, mutationFn: async (data: Record<string, string>) => {
    let key = sessionStorage.getItem('tisa-checkout-key');
    if (!key) { key = crypto.randomUUID(); sessionStorage.setItem('tisa-checkout-key', key); }
    return (await accountApi.post<S['Order']>('/api/v1/orders/checkout/', { ...data, checkout_key: key })).data;
  }, onSuccess: data => {
    sessionStorage.setItem('tisa-checkout-order-id', String(data.id));
    setOrder(data);
  } });
  if (cart.isPending || profile.isPending || (savedOrderId && savedOrder.isPending)) return <p role="status">در حال دریافت اطلاعات خرید…</p>;
  if (cart.isError || profile.isError) return <div role="alert"><p>{errorMessage(cart.error ?? profile.error)}</p><a href="/api/v1/site/accounts/login/?next=/api/v1/site/order/create/">ورود به حساب</a><button onClick={() => { void cart.refetch(); void profile.refetch(); }}>تلاش دوباره</button></div>;
  function startNewOrder() {
    sessionStorage.removeItem('tisa-checkout-key');
    sessionStorage.removeItem('tisa-checkout-order-id');
    setSavedOrderId(null);
    setOrder(null);
    checkout.reset();
  }
  if (savedOrderId && savedOrder.isError) return <div role="alert"><p>بازیابی سفارش ممکن نشد. برای جلوگیری از ثبت تکراری، ابتدا دوباره تلاش کنید یا سفارش‌ها را بررسی کنید.</p><button onClick={() => void savedOrder.refetch()}>تلاش دوباره</button><a href="/api/v1/site/accounts/profile/#orders">مشاهده سفارش‌ها</a><button type="button" onClick={startNewOrder}>شروع سفارش تازه</button></div>;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>;
    checkout.mutate(data);
  }
  const currentOrder = order ?? savedOrder.data;
  if (currentOrder) return <div className="space-y-4"><p role="status">سفارش {currentOrder.id} ثبت شد.</p><p>مبلغ: {new Intl.NumberFormat('fa').format(currentOrder.total_price)} تومان</p>{currentOrder.is_paid ? <p>پرداخت تأیید شده است.</p> : <PayButton orderId={currentOrder.id} />}<a href="/api/v1/site/accounts/profile/#orders">مشاهده سفارش‌ها و فایل‌ها</a><button type="button" onClick={startNewOrder}>شروع سفارش تازه</button></div>;
  if (!cart.data.items.length) return <p>سبد خرید خالی است. <a href="/api/v1/site/products/">انتخاب دوره</a></p>;
  return <div className="grid gap-6 md:grid-cols-2">
    <form onSubmit={submit} className="space-y-4">
      <h2 className="text-xl font-bold">اطلاعات خریدار</h2>
      <label className="block">نام<input name="first_name" className="form-control" required maxLength={100} defaultValue={draft?.values.first_name ?? profile.data?.first_name} autoComplete="given-name" /></label>
      <label className="block">نام خانوادگی<input name="last_name" className="form-control" required maxLength={100} defaultValue={draft?.values.last_name ?? profile.data?.last_name} autoComplete="family-name" /></label>
      <label className="block">تلفن<input name="phone_number" defaultValue={draft?.values.phone_number} className="form-control" type="tel" required maxLength={15} autoComplete="tel" /></label>
      <label className="block">آدرس<textarea name="address" defaultValue={draft?.values.address} className="form-control" maxLength={700} autoComplete="street-address" /></label>
      <label className="block">یادداشت<textarea name="order_notes" defaultValue={draft?.values.order_notes} className="form-control" maxLength={700} /></label>
      {checkout.isError && <p role="alert">{errorMessage(checkout.error)}</p>}
      <button disabled={checkout.isPending}>{checkout.isPending ? 'در حال ثبت…' : 'ثبت سفارش'}</button>
      <button type="button" disabled={checkout.isPending} onClick={startNewOrder}>شروع سفارش تازه</button>
    </form>
    <div><h2 className="text-xl font-bold">خلاصه خرید</h2>{cart.data.items.map(item => <p key={item.product.id}>{item.product.title} × {item.quantity}</p>)}<p>مجموع: {new Intl.NumberFormat('fa').format(cart.data.total_price)} تومان</p><a href="/api/v1/site/cart/">ویرایش سبد</a></div>
  </div>;
}
