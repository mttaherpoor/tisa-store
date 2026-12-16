import { ShoppingBag } from 'lucide-react';
import { translate } from '../../shared/i18n';
import type { ComponentProps } from 'react';
import { readPageData } from '../../shared/page-data';
import { Checkout } from './Checkout';

export function CheckoutPage() {
  const draft = readPageData<ComponentProps<typeof Checkout>['draft']>();
  return <section className="site-container py-8 sm:py-12" aria-labelledby="checkout-heading">
    <div className="mb-6 flex items-start gap-3">
      <span className="account-icon"><ShoppingBag size={23} aria-hidden="true" /></span>
      <div>
        <h1 id="checkout-heading" className="mb-1 text-2xl font-bold sm:text-3xl">{translate('Checkout')}</h1>
        <p className="account-muted m-0">{translate('Review your information and complete payment to finish your registration.')}</p>
      </div>
    </div>
    {draft?.errors.length ? <ul className="notice notice-error" role="alert">{draft.errors.map((error, index) => <li key={index}>{error}</li>)}</ul> : null}
    <Checkout draft={draft} />
  </section>;
}
