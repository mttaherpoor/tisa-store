import { translate } from '../../shared/i18n';
import { Cart } from './Cart';

export function CartPage() {
  return <>
    <section className="bg-gradient-to-br from-[#2c4a9a] to-emerald-800 px-4 py-16 text-center text-white">
      <h1 className="mb-3 text-4xl font-bold">{translate('Shopping Cart')}</h1>
      <p className="mx-auto max-w-2xl text-lg">{translate('Review your selected courses and continue to complete your registration.')}</p>
    </section>
    <section className="mx-auto max-w-5xl px-4 py-12" aria-label={translate('Shopping cart contents')}>
      <Cart />
    </section>
  </>;
}
