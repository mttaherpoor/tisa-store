import { translate } from '../../shared/i18n';
import { useMutation } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
export function ProductActions({ productId }: { productId: number }) {
  const mutation = useMutation({ mutationFn: async (kind: 'cart' | 'wishlist') => {
    await accountApi.get('/api/v1/cart/');
    return accountApi.post(`/api/v1/${kind}/`, { product_id: productId, quantity: 1 });
  } });
  return <div className="flex flex-wrap items-center gap-4 p-4">
    <button disabled={mutation.isPending} onClick={() => mutation.mutate('cart')}>{translate('Add to cart')}</button>
    <button disabled={mutation.isPending} onClick={() => mutation.mutate('wishlist')}>{translate('Save to wishlist')}</button>
    {mutation.isSuccess && <p role="status">{translate('Saved.')}</p>}
    {mutation.isError && <p role="alert">{errorMessage(mutation.error)} <a href={`/accounts/login/?next=${encodeURIComponent(location.pathname)}`}>{translate('Sign in', undefined, 'heading')}</a></p>}
    <a href="/cart/">{translate('View cart')}</a>
  </div>;
}
