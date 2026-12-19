import { CoursePrice } from '../products/CoursePrice';
import { ZeroTotalCheckout } from './ZeroTotalCheckout';
import { CircleCheck, Package } from 'lucide-react';
import { formatLocalizedNumber } from '../../shared/catalog';
import { formatMessage, storefrontLocale, translate } from '../../shared/i18n';
import { useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';
import { PayButton } from './PayButton';

type S = components['schemas'];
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
    if (data.is_paid && data.total_price === 0) {
      sessionStorage.removeItem('tisa-checkout-key');
      sessionStorage.removeItem('tisa-checkout-order-id');
      location.assign('/accounts/profile/#orders');
      return;
    }
    sessionStorage.setItem('tisa-checkout-order-id', String(data.id));
    setOrder(data);
  } });
  if (cart.isPending || profile.isPending || (savedOrderId && savedOrder.isPending)) return <p role="status">{translate('Loading checkout…')}</p>;
  if (cart.isError || profile.isError) return <div role="alert"><p>{errorMessage(cart.error ?? profile.error)}</p><a href="/accounts/login/?next=/order/create/">{translate('Sign in', undefined, 'heading')}</a><button onClick={() => { void cart.refetch(); void profile.refetch(); }}>{translate('Try again')}</button></div>;
  function startNewOrder() {
    sessionStorage.removeItem('tisa-checkout-key');
    sessionStorage.removeItem('tisa-checkout-order-id');
    setSavedOrderId(null);
    setOrder(null);
    checkout.reset();
  }
  if (savedOrderId && savedOrder.isError) return <div role="alert"><p>{translate('Unable to restore the order. Try again or check your orders before starting a new one.')}</p><button onClick={() => void savedOrder.refetch()}>{translate('Try again')}</button><a href="/accounts/profile/#orders">{translate('View orders')}</a><button type="button" onClick={startNewOrder}>{translate('Start a new order')}</button></div>;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>;
    checkout.mutate(data);
  }
  const currentOrder = order ?? savedOrder.data;
  const formatPrice = (value: number) => formatLocalizedNumber(value, storefrontLocale());
  if (currentOrder) return <section className="site-panel mx-auto max-w-xl p-5 sm:p-7">
    <div className="flex items-start gap-3">
      <span className="account-icon"><CircleCheck size={24} aria-hidden="true" /></span>
      <div>
        <h2 className="mb-1 text-xl font-bold" role="status">{formatMessage('Order {id} placed.', { id: currentOrder.id })}</h2>
        <p className="account-muted m-0">{currentOrder.is_paid ? translate('Payment confirmed.') : translate('Awaiting payment')}</p>
      </div>
    </div>
    <p className="account-box mt-5 font-semibold">{formatMessage('Amount: {price} Toman', { price: formatPrice(currentOrder.total_price) })}</p>
    <div className="flex flex-wrap gap-2">
      {!currentOrder.is_paid && <PayButton orderId={currentOrder.id} />}
      <a className="site-button account-action" href="/accounts/profile/#orders">{translate('View orders and files')}</a>
      <button className="site-button" type="button" onClick={startNewOrder}>{translate('Start a new order')}</button>
    </div>
  </section>;
  if (!cart.data.items.length) return <div className="account-empty">
    <span className="account-icon"><Package size={22} aria-hidden="true" /></span>
    <p className="m-0">{translate('Your cart is empty.')}</p>
    <a className="site-button site-button-primary" href="/courses/">{translate('Choose a course')}</a>
  </div>;
  if (cart.data.total_price === 0) return <ZeroTotalCheckout ids={cart.data.items.map(item => item.product.id)} className="site-button site-button-primary" />;
  return <div className="checkout-layout">
    <form onSubmit={submit} className="site-panel space-y-4 p-4 sm:p-6">
      <h2 className="account-heading">{translate('Buyer information')}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block min-w-0">{translate('Name')}<input name="first_name" className="site-field" required maxLength={100} defaultValue={draft?.values.first_name ?? profile.data?.first_name} autoComplete="given-name" /></label>
        <label className="block min-w-0">{translate('Last name')}<input name="last_name" className="site-field" required maxLength={100} defaultValue={draft?.values.last_name ?? profile.data?.last_name} autoComplete="family-name" /></label>
      </div>
      <label className="block">{translate('Phone')}<input name="phone_number" defaultValue={draft?.values.phone_number} className="site-field" type="tel" dir="ltr" required maxLength={15} autoComplete="tel" /></label>
      <label className="block">{translate('Address')}<textarea name="address" defaultValue={draft?.values.address} className="site-field" rows={2} maxLength={700} autoComplete="street-address" /></label>
      <label className="block">{translate('Notes')}<textarea name="order_notes" defaultValue={draft?.values.order_notes} className="site-field" rows={2} maxLength={700} /></label>
      {checkout.isError && <p className="notice notice-error" role="alert">{errorMessage(checkout.error)}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="site-button site-button-primary" disabled={checkout.isPending}>{checkout.isPending ? translate('Submitting…', undefined, 'registration') : translate('Place order')}</button>
        <button className="site-button account-action" type="button" disabled={checkout.isPending} onClick={startNewOrder}>{translate('Start a new order')}</button>
      </div>
    </form>
    <aside className="site-panel p-4 sm:p-6" aria-labelledby="checkout-summary">
      <h2 id="checkout-summary" className="account-heading">{translate('Order summary')}</h2>
      <ul className="divide-y divide-slate-200 text-sm dark:divide-slate-700">
        {cart.data.items.map(item => <li className="break-words py-2" dir="auto" key={item.product.id}>{item.product.title} <CoursePrice product={item.product} /></li>)}
      </ul>
      <p className="mt-4 border-t border-slate-200 pt-4 font-bold dark:border-slate-700">{formatMessage('Total: {price} Toman', { price: formatPrice(cart.data.total_price) })}</p>
      <a className="site-button account-action" href="/cart/">{translate('Edit cart')}</a>
    </aside>
  </div>;
}
