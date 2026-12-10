import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { components } from '../../schema';
import { accountApi, allPages } from '../../shared/api/account-api';
import { productUrl } from '../../shared/catalog';
import { AccountChangeStatus, AccountPanel, useAccountProfile } from './AccountPanel';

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
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['account'] }); },
  });

  return <AccountPanel profile={profile} query={wishlist}>
    <AccountChangeStatus saved={mutation.isSuccess} failed={mutation.isError} error={mutation.error} />
    {!wishlist.data?.length && <p>علاقه‌مندی‌ها خالی است.</p>}
    {wishlist.data?.map(item => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
      <a href={productUrl(item.product.slug)}>{item.product.title}</a>
      <button disabled={mutation.isPending} onClick={() => mutation.mutate({ remove: item.id })}>حذف {item.product.title}</button>
      <button disabled={mutation.isPending} onClick={() => mutation.mutate({ addToCart: item.product.id })}>افزودن به سبد</button>
    </article>)}
    <a href="/api/v1/site/products/">مشاهده دوره‌ها</a>
  </AccountPanel>;
}
