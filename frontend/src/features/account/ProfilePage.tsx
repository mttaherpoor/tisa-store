import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { accountApi, allPages, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';
import { Orders } from '../checkout/Orders';
import { ProfileSettings } from './ProfileSettings';
import { TicketsPanel } from './TicketsPanel';
import { WishlistPanel } from './WishlistPanel';

type S = components['schemas'];
const sections = { dashboard: 'داشبورد', 'profile-info': 'اطلاعات حساب', orders: 'سوابق خرید', wishlist: 'علاقه‌مندی‌ها', security: 'امنیت حساب', support: 'پشتیبانی' } as const;
type Section = keyof typeof sections;
function currentSection(): Section {
  const name = location.hash.slice(1);
  return Object.hasOwn(sections, name) ? name as Section : 'dashboard';
}
function Dashboard() {
  const orders = useQuery({ queryKey: ['orders'], queryFn: () => allPages<S['Order']>('/api/v1/orders/'), retry: false });
  const wishlist = useQuery({ queryKey: ['account', 'wishlist'], queryFn: () => allPages<S['Wishlist']>('/api/v1/wishlist/'), retry: false });
  const tickets = useQuery({ queryKey: ['account', 'tickets'], queryFn: () => allPages<S['Ticket']>('/api/v1/tickets/'), retry: false });
  if (orders.isPending || wishlist.isPending || tickets.isPending) return <p role="status">در حال دریافت اطلاعات…</p>;
  if (orders.isError || wishlist.isError || tickets.isError) return <div role="alert"><p>دریافت اطلاعات حساب انجام نشد.</p><button onClick={() => { void orders.refetch(); void wishlist.refetch(); void tickets.refetch(); }}>تلاش دوباره</button></div>;
  return <section><h2 className="text-xl font-bold">نمای کلی حساب</h2><div className="grid gap-4 md:grid-cols-3"><p>خریدهای موفق: {orders.data.filter(order => order.is_paid).length}</p><p>علاقه‌مندی‌ها: {wishlist.data.length}</p><p>تیکت‌های باز: {tickets.data.filter(ticket => ticket.status !== 'c').length}</p></div></section>;
}
function Security() {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const change = useMutation({ mutationFn: async () => {
    await accountApi.get('/api/v1/me/');
    return accountApi.post('/api/v1/auth/browser/v1/account/password/change', { current_password: current, new_password: password });
  }, onSuccess: () => { setCurrent(''); setPassword(''); setConfirmation(''); } });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMismatch(password !== confirmation);
    if (password === confirmation && !change.isPending) change.mutate();
  }
  return <section><h2 className="text-xl font-bold">امنیت حساب</h2><form onSubmit={submit} className="space-y-4">
    <label className="block">رمز عبور فعلی<input type="password" autoComplete="current-password" required value={current} onChange={event => setCurrent(event.target.value)} className="form-control" /></label>
    <label className="block">رمز عبور جدید<input type="password" autoComplete="new-password" required value={password} onChange={event => setPassword(event.target.value)} className="form-control" /></label>
    <label className="block">تکرار رمز عبور جدید<input type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} className="form-control" /></label>
    {mismatch && <p role="alert">رمز عبور جدید و تکرار آن یکسان نیستند.</p>}{change.isError && <p role="alert">{errorMessage(change.error)}</p>}{change.isSuccess && <p role="status">رمز عبور تغییر کرد.</p>}
    <button disabled={change.isPending}>تغییر رمز عبور</button>
  </form></section>;
}
export function ProfilePage() {
  const [section, setSection] = useState<Section>(currentSection);
  useEffect(() => { const update = () => setSection(currentSection()); window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update); }, []);
  return <section className="mx-auto max-w-6xl px-4 py-12"><h1 className="mb-6 text-3xl font-bold">حساب کاربری</h1>
    <div className="grid gap-8 md:grid-cols-[14rem_1fr]"><nav aria-label="بخش‌های حساب" className="flex flex-wrap gap-3 md:flex-col">{Object.entries(sections).map(([key, title]) => <a key={key} href={`#${key}`} aria-current={section === key ? 'page' : undefined}>{title}</a>)}<a href="/api/v1/site/accounts/logout/">خروج از حساب</a></nav>
      <div>{section === 'dashboard' ? <Dashboard /> : section === 'profile-info' ? <ProfileSettings /> : section === 'orders' ? <Orders /> : section === 'wishlist' ? <WishlistPanel /> : section === 'security' ? <Security /> : <TicketsPanel />}</div>
    </div>
  </section>;
}
