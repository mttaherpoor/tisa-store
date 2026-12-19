import { ShoppingCart } from 'lucide-react';
import { translate } from '../../shared/i18n';
import { Cart } from './Cart';

export function CartPage({ authenticated = false }: { authenticated?: boolean }) {
  return <section className="bg-linear-to-b from-slate-100 to-blue-50 px-4 py-8 sm:py-12 dark:from-slate-950 dark:to-slate-900">
    <div className="mx-auto max-w-6xl">
      <header className="mb-6 flex items-start gap-3">
        <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-800 dark:bg-slate-800 dark:text-sky-300">
          <ShoppingCart size={23} aria-hidden="true" />
        </div>
        <div>
          <h1 className="mb-2 text-3xl! leading-tight font-bold! text-slate-950 dark:text-slate-50">{translate('Shopping Cart')}</h1>
          <p className="mb-0 text-sm leading-6 text-slate-600 dark:text-slate-300">{translate('Review your selected courses and continue to complete your registration.')}</p>
        </div>
      </header>
      <Cart authenticated={authenticated} />
    </div>
  </section>;
}
