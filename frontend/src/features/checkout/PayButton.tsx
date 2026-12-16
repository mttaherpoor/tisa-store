import { translate } from '../../shared/i18n';
import { useMutation } from '@tanstack/react-query';
import { accountApi, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';

export function PayButton({ orderId }: { orderId: number }) {
  const pay = useMutation({
    retry: false,
    mutationFn: async () => {
      await accountApi.get('/api/v1/me/');
      return (await accountApi.post<components['schemas']['PaymentStart']>(`/api/v1/orders/${orderId}/pay/`)).data;
    },
    onSuccess: data => window.location.assign(data.payment_url),
  });

  return <>
    <button type="button" className="site-button site-button-primary" disabled={pay.isPending} onClick={() => pay.mutate()}>
      {pay.isPending ? translate('Connecting…') : translate('Pay with Zarinpal')}
    </button>
    {pay.isError && <p role="alert">{errorMessage(pay.error)}</p>}
  </>;
}
