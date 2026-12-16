import { CircleUserRound, Heart, LayoutDashboard, LifeBuoy, LockKeyhole, LogOut, Package } from 'lucide-react';
import { storefrontLocale, translate } from '../../shared/i18n';
import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { accountApi, allPages, errorMessage } from '../../shared/api/account-api';
import type { components } from '../../schema';
import { Orders } from '../checkout/Orders';
import { ProfileSettings } from './ProfileSettings';
import { TicketsPanel } from './TicketsPanel';
import { WishlistPanel } from './WishlistPanel';

type S = components['schemas'];
const sections = {
  dashboard: ['Dashboard', LayoutDashboard],
  'profile-info': ['Account information', CircleUserRound],
  orders: ['Purchase history', Package],
  wishlist: ['Wishlist', Heart],
  security: ['Account security', LockKeyhole],
  support: ['Support', LifeBuoy],
} as const;
type Section = keyof typeof sections;
function currentSection(): Section {
  const name = location.hash.slice(1);
  return Object.hasOwn(sections, name) ? name as Section : 'dashboard';
}
function Dashboard() {
  const orders = useQuery({ queryKey: ['orders'], queryFn: () => allPages<S['Order']>('/api/v1/orders/'), retry: false });
  const wishlist = useQuery({ queryKey: ['account', 'wishlist'], queryFn: () => allPages<S['Wishlist']>('/api/v1/wishlist/'), retry: false });
  const tickets = useQuery({ queryKey: ['account', 'tickets'], queryFn: () => allPages<S['Ticket']>('/api/v1/tickets/'), retry: false });
  if (orders.isPending || wishlist.isPending || tickets.isPending) return <p role="status">{translate('Loading…')}</p>;
  if (orders.isError || wishlist.isError || tickets.isError) return <div role="alert"><p>{translate('Unable to load account information.')}</p><button onClick={() => { void orders.refetch(); void wishlist.refetch(); void tickets.refetch(); }}>{translate('Try again')}</button></div>;
  const stats = [
    { section: 'orders', label: 'Successful purchases:', value: orders.data.filter(order => order.is_paid).length },
    { section: 'wishlist', label: 'Wishlist:', value: wishlist.data.length },
    { section: 'support', label: 'Open tickets:', value: tickets.data.filter(ticket => ticket.status !== 'c').length },
  ] as const;
  const format = new Intl.NumberFormat(storefrontLocale());
  return <section>
    <h2 className="account-heading">{translate('Account overview')}</h2>
    <div className="grid gap-3 sm:grid-cols-3">
      {stats.map(({ section, label, value }) => {
        const Icon = sections[section][1];
        return <a key={section} href={`#${section}`} className="account-stat">
          <span className="account-icon"><Icon size={20} aria-hidden="true" /></span>
          <strong className="text-2xl tabular-nums">{format.format(value)}</strong>
          <span className="account-muted">{translate(label).replace(/[:：]$/, '')}</span>
        </a>;
      })}
    </div>
  </section>;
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
  return <section><h2 className="account-heading">{translate('Account security')}</h2><form onSubmit={submit} className="account-form">
    <label className="block">{translate('Current password')}<input type="password" autoComplete="current-password" required value={current} onChange={event => setCurrent(event.target.value)} className="site-field" /></label>
    <label className="block">{translate('Set a new password')}<input type="password" autoComplete="new-password" required value={password} onChange={event => setPassword(event.target.value)} className="site-field" /></label>
    <label className="block">{translate('Repeat new password')}<input type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} className="site-field" /></label>
    {mismatch && <p role="alert">{translate('The new passwords do not match.')}</p>}{change.isError && <p role="alert">{errorMessage(change.error)}</p>}{change.isSuccess && <p role="status">{translate('Your password has been changed.')}</p>}
    <button className="site-button site-button-primary" disabled={change.isPending}>{translate('Change password')}</button>
  </form></section>;
}
export function ProfilePage() {
  const [section, setSection] = useState<Section>(currentSection);
  useEffect(() => { const update = () => setSection(currentSection()); window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update); }, []);
  return <section className="site-container py-8 sm:py-12">
    <div className="mb-6 flex items-center gap-3">
      <span className="account-icon"><CircleUserRound size={23} aria-hidden="true" /></span>
      <h1 className="m-0 text-2xl font-bold sm:text-3xl">{translate('Profile')}</h1>
    </div>
    <div className="account-layout">
      <nav aria-label={translate('Account sections')} className="account-nav site-panel">
        {Object.entries(sections).map(([key, [title, Icon]]) =>
          <a key={key} href={`#${key}`} aria-current={section === key ? 'page' : undefined}>
            <Icon size={19} aria-hidden="true" />{translate(title)}
          </a>
        )}
        <a href="/accounts/logout/"><LogOut size={19} aria-hidden="true" />{translate('Sign out', undefined, 'heading')}</a>
      </nav>
      <div className="account-content site-panel">
        {section === 'dashboard' ? <Dashboard /> : section === 'profile-info' ? <ProfileSettings /> : section === 'orders' ? <Orders /> : section === 'wishlist' ? <WishlistPanel /> : section === 'security' ? <Security /> : <TicketsPanel />}
      </div>
    </div>
  </section>;
}
