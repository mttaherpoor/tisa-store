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
  if (currentOrder) return <div className="space-y-4">
    <p role="status">{formatMessage('Order {id} placed.', { id: currentOrder.id })}</p>
    <p>{formatMessage('Amount: {price} Toman', { price: formatPrice(currentOrder.total_price) })}</p>
    {currentOrder.is_paid ? <p>{translate('Payment confirmed.')}</p> : <PayButton orderId={currentOrder.id} />}
    <a href="/accounts/profile/#orders">{translate('View orders and files')}</a>
    <button type="button" onClick={startNewOrder}>{translate('Start a new order')}</button>
  </div>;
  if (!cart.data.items.length) return <p>{translate('Your cart is empty.')}{' '}<a href="/products/">{translate('Choose a course')}</a></p>;
  return <div className="grid gap-6 md:grid-cols-2">
    <form onSubmit={submit} className="space-y-4">
      <h2 className="text-xl font-bold">{translate('Buyer information')}</h2>
      <label className="block">{translate('Name')}<input name="first_name" className="form-control" required maxLength={100} defaultValue={draft?.values.first_name ?? profile.data?.first_name} autoComplete="given-name" /></label>
      <label className="block">{translate('Last name')}<input name="last_name" className="form-control" required maxLength={100} defaultValue={draft?.values.last_name ?? profile.data?.last_name} autoComplete="family-name" /></label>
      <label className="block">{translate('Phone')}<input name="phone_number" defaultValue={draft?.values.phone_number} className="form-control" type="tel" required maxLength={15} autoComplete="tel" /></label>
      <label className="block">{translate('Address')}<textarea name="address" defaultValue={draft?.values.address} className="form-control" maxLength={700} autoComplete="street-address" /></label>
      <label className="block">{translate('Notes')}<textarea name="order_notes" defaultValue={draft?.values.order_notes} className="form-control" maxLength={700} /></label>
      {checkout.isError && <p role="alert">{errorMessage(checkout.error)}</p>}
      <button disabled={checkout.isPending}>{checkout.isPending ? translate('Submitting…', undefined, 'registration') : translate('Place order')}</button>
      <button type="button" disabled={checkout.isPending} onClick={startNewOrder}>{translate('Start a new order')}</button>
    </form>
    <div><h2 className="text-xl font-bold">{translate('Order summary')}</h2>{cart.data.items.map(item => <p key={item.product.id}>{item.product.title} × {item.quantity}</p>)}<p>{formatMessage('Total: {price} Toman', { price: formatPrice(cart.data.total_price) })}</p><a href="/cart/">{translate('Edit cart')}</a></div>
  </div>;
}
