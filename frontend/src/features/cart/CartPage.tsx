import { Cart } from './Cart';

export function CartPage() {
  const fa = (document.documentElement.lang || 'fa').startsWith('fa');
  return <>
    <section className="bg-gradient-to-br from-[#2c4a9a] to-emerald-800 px-4 py-16 text-center text-white">
      <h1 className="mb-3 text-4xl font-bold">{fa ? 'سبد خرید' : 'Shopping Cart'}</h1>
      <p className="mx-auto max-w-2xl text-lg">{fa ? 'دوره‌های انتخاب‌شده را بررسی کنید و برای تکمیل ثبت‌نام ادامه دهید.' : 'Review your selected courses and continue to complete your registration.'}</p>
    </section>
    <section className="mx-auto max-w-5xl px-4 py-12" aria-label={fa ? 'محتوای سبد خرید' : 'Shopping cart contents'}>
      <Cart />
    </section>
  </>;
}
