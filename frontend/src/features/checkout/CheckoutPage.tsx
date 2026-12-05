import { Checkout } from './Checkout';

export function CheckoutPage() {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  return <>
    <section className="bg-gradient-to-br from-[#2c4a9a] to-[#4caf50] px-4 py-16 text-center text-white">
      <h1 className="mb-3 text-4xl font-bold">{fa ? 'تکمیل سفارش' : 'Checkout'}</h1>
      <p className="mx-auto max-w-2xl text-lg">{fa ? 'اطلاعات خود را بررسی کنید و برای تکمیل ثبت‌نام پرداخت را انجام دهید.' : 'Review your information and complete payment to finish your registration.'}</p>
    </section>
    <section className="mx-auto max-w-5xl px-4 py-12" aria-label={fa ? 'اطلاعات سفارش' : 'Order information'}>
      <Checkout />
    </section>
  </>;
}
