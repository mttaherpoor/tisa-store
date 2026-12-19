import { useMutation } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import { translate } from '../../shared/i18n';

export function ZeroTotalCheckout({ ids, className, authenticated = true, disabled = false }: {
  ids: number[]; className: string; authenticated?: boolean; disabled?: boolean;
}) {
  const enrollment = useMutation({
    mutationFn: async () => {
      await accountApi.get('/api/v1/cart/');
      await accountApi.post('/api/v1/orders/enroll/', { product_ids: ids });
    },
    onSuccess: () => location.assign('/accounts/profile/#orders'),
  });
  const label = translate('Continue to checkout');
  const login = '/accounts/login/?next=/cart/';
  if (!authenticated) return <a className={className} href={login}>{label}</a>;
  return <>
    <button type="button" className={className} disabled={disabled || enrollment.isPending} onClick={() => enrollment.mutate()}>{label}</button>
    {enrollment.isError && <p role="alert">{errorMessage(enrollment.error)}</p>}
  </>;
}
