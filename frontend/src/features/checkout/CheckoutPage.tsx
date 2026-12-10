import { translate } from '../../shared/i18n';
import type { ComponentProps } from 'react';
import { readPageData } from '../../shared/page-data';
import { Checkout } from './Checkout';

export function CheckoutPage() {
  const draft = readPageData<ComponentProps<typeof Checkout>['draft']>();
  return <>
    <section className="bg-gradient-to-br from-[#2c4a9a] to-emerald-800 px-4 py-16 text-center text-white">
      <h1 className="mb-3 text-4xl font-bold">{translate('Checkout')}</h1>
      <p className="mx-auto max-w-2xl text-lg">{translate('Review your information and complete payment to finish your registration.')}</p>
    </section>
    <section className="mx-auto max-w-5xl px-4 py-12" aria-label={translate('Order information')}>
      {draft?.errors.length ? <ul role="alert">{draft.errors.map((error, index) => <li key={index}>{error}</li>)}</ul> : null}
      <Checkout draft={draft} />
    </section>
  </>;
}
