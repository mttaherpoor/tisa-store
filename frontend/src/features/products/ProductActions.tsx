import { notify } from '../../shared/notifications';
import { needsLogin, notifyFailure } from '../../shared/api/action-feedback';
import { translate } from '../../shared/i18n';
import { useMutation } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import { Heart, ShoppingCart } from 'lucide-react';
export function ProductActions({ productId }: { productId: number }) {
  const mutation = useMutation({ mutationFn: async (kind: 'cart' | 'wishlist') => {
    await accountApi.get('/api/v1/cart/');
    return accountApi.post(`/api/v1/${kind}/`, { product_id: productId, quantity: 1 });
  }, onSuccess: (_, kind) => {
    notify.success(translate(kind === 'cart' ? 'Added to cart.' : 'Added to wishlist.'));
  }, onError: error => { if (!needsLogin(error)) notifyFailure(error); } });
  return <div className="flex flex-col gap-3">
    <button className="site-button card-action inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl! border-0! px-4 py-3 font-semibold" disabled={mutation.isPending} onClick={() => mutation.mutate('cart')}><ShoppingCart size={18} aria-hidden="true" />{translate('Add to cart')}</button>
    <button className="site-button inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl! border border-slate-300! bg-white! px-4 py-3 font-semibold text-slate-700! hover:bg-slate-50! dark:border-slate-600! dark:bg-slate-900! dark:text-slate-100!" disabled={mutation.isPending} onClick={() => mutation.mutate('wishlist')}><Heart size={18} aria-hidden="true" />{translate('Save to wishlist')}</button>
    {mutation.isError && needsLogin(mutation.error) && <p role="alert">{errorMessage(mutation.error)} <a href={`/accounts/login/?next=${encodeURIComponent(location.pathname)}`}>{translate('Sign in', undefined, 'heading')}</a></p>}
    <a className="site-button card-link min-h-12 border-slate-300 dark:border-slate-600" href="/cart/"><ShoppingCart size={18} aria-hidden="true" />{translate('View cart')}</a>
  </div>;
}
