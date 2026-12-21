import { notify } from '../../shared/notifications';
import { notifyFailure } from '../../shared/api/action-feedback';
import { CoursePrice } from '../products/CoursePrice';
import { Heart } from 'lucide-react';
import { translate } from '../../shared/i18n';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { components } from '../../schema';
import { accountApi, allPages } from '../../shared/api/account-api';
import { productUrl } from '../../shared/catalog';
import { AccountPanel, useAccountProfile } from './AccountPanel';

type WishlistAction = { remove: number } | { addToCart: number };

export function WishlistPanel() {
  const client = useQueryClient();
  const profile = useAccountProfile();
  const wishlist = useQuery({
    queryKey: ['account', 'wishlist'],
    queryFn: () => allPages<components['schemas']['Wishlist']>('/api/v1/wishlist/'),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (action: WishlistAction) => {
      if ('remove' in action) {
        return accountApi.request({ method: 'delete', url: `/api/v1/wishlist/${action.remove}/` });
      }
      return accountApi.request({
        method: 'post',
        url: '/api/v1/cart/',
        data: { product_id: action.addToCart, quantity: 1 },
      });
    },
    onError: notifyFailure,
    onSuccess: (_, action) => {
      notify.success(translate('remove' in action ? 'Removed from wishlist.' : 'Added to cart.'));
      void client.invalidateQueries({ queryKey: ['account'] });
    },
  });

  return <AccountPanel profile={profile} query={wishlist}>
    <h2 className="account-heading">{translate('Wishlist')}</h2>

    {!wishlist.data?.length && <div className="account-empty"><span className="account-icon"><Heart size={20} aria-hidden="true" /></span><p className="account-muted m-0">{translate('Your wishlist is empty.')}</p></div>}
    {wishlist.data?.map(item => <article key={item.id} className="account-box flex flex-wrap items-center gap-3">
      <a className="min-w-0 grow break-words font-semibold" href={productUrl(item.product.slug)}>{item.product.title}</a>
      <CoursePrice product={item.product} />
      <button className="site-button account-action" disabled={mutation.isPending} onClick={() => mutation.mutate({ remove: item.id })}>{translate('Delete')}{' '}{item.product.title}</button>
      <button className="site-button site-button-primary" disabled={mutation.isPending} onClick={() => mutation.mutate({ addToCart: item.product.id })}>{translate('Add to cart')}</button>
    </article>)}
    <a className="site-button account-action" href="/courses/">{translate('Browse courses')}</a>
  </AccountPanel>;
}
