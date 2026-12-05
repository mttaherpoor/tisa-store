import { useMutation } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
export function ProductActions({ productId }: { productId: number }) {
  const mutation = useMutation({ mutationFn: async (kind: 'cart' | 'wishlist') => {
    await accountApi.get('/api/v1/cart/');
    return accountApi.post(`/api/v1/${kind}/`, { product_id: productId, quantity: 1 });
  } });
  return <div className="flex flex-wrap items-center gap-4 p-4">
    <button disabled={mutation.isPending} onClick={() => mutation.mutate('cart')}>افزودن به سبد</button>
    <button disabled={mutation.isPending} onClick={() => mutation.mutate('wishlist')}>ذخیره در علاقه‌مندی‌ها</button>
    {mutation.isSuccess && <p role="status">ثبت شد.</p>}
    {mutation.isError && <p role="alert">{errorMessage(mutation.error)} <a href={`/api/v1/site/accounts/login/?next=${encodeURIComponent(location.pathname)}`}>ورود به حساب</a></p>}
    <a href="/api/v1/site/cart/">مشاهده سبد</a>
  </div>;
}
