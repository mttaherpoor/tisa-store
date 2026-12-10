import { storefrontLocale, translate } from '../shared/i18n';
import { useState } from 'react';
import { ThemeControl } from './ThemeControl';

const site = '/';
const links = [
  ['', 'Home'],
  ['products/', 'Academy'],
  ['learning/', 'Learning Paths'],
  ['blog/', 'Blog'],
  ['aboutus/', 'About Us'],
  ['contactus/', 'Contact Us'],
] as const;
type HeaderContext = { accountName?: string; cartCount?: string | number; freeResources?: string };

export function SiteHeader({ host, context = host.dataset }: { host: HTMLElement; context?: HeaderContext }) {
  const [open, setOpen] = useState(false);
  const { accountName, cartCount, freeResources } = context;
  return <>
    <div className="bg-slate-900 py-2 text-center text-sm text-slate-100"><div className="container flex flex-wrap items-center justify-center gap-2 lg:justify-between">
      <span>{translate('Free GIS Resources • ArcGIS Academy • Python for GIS • PostGIS • Spatial Decision Support')}</span>
      <ThemeControl persian={storefrontLocale() === 'fa'} />
    </div></div>
    <header className="bg-white! shadow-sm dark:bg-slate-900!">
      <nav className="container navbar navbar-expand-lg py-3" aria-label={translate('Main navigation')}>
        <div className="container-fluid p-0">
          <a className="navbar-brand d-flex align-items-center" href={site}>
            <img src="/static/images/logo.png" width={64} height={64} className="me-3" alt="" />
            <span className="fs-3 tv-brand">TisaVista</span>
          </a>
          <button type="button" className="navbar-toggler" aria-controls="mainNavbar" aria-expanded={open} aria-label={translate('Toggle navigation')} onClick={() => setOpen(value => !value)}>
            <span className="navbar-toggler-icon" />
          </button>
          <div className="navbar-collapse site-navigation-menu" data-open={open} id="mainNavbar">
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              {links.map(([path, label]) => <li className="nav-item" key={path}>
                <a className="nav-link" href={site + path} aria-current={location.pathname === site + path ? 'page' : undefined}>{translate(label)}</a>
              </li>)}
              <li className="nav-item"><a className="nav-link" href={freeResources || site + 'blog/'}>{translate('Free Resources')}</a></li>
            </ul>
            <div className="d-flex flex-wrap align-items-center gap-3">
              <a href={site + 'products/'} aria-label={translate('Search')}><i aria-hidden="true" className="bi bi-search" /></a>
              <a href={site + 'cart/'} aria-label={translate('Shopping cart')}><i aria-hidden="true" className="bi bi-cart-fill" /> {Number(cartCount) > 0 && cartCount}</a>
              {accountName ? <details>
                <summary>{accountName}</summary>
                <ul className="list-unstyled mb-0">
                  <li><a href={site + 'accounts/profile/'}>{translate('Profile')}</a></li>
                  <li><a href={site + 'accounts/profile/#orders'}>{translate('Orders')}</a></li>
                  <li><a href={site + 'accounts/logout/'}>{translate('Logout')}</a></li>
                </ul>
              </details> : <>
                <a href={site + 'accounts/login/'}>{translate('Login')}</a>
                <a className="btn btn-success btn-sm" href={site + 'accounts/signup/'}>{translate('Sign up')}</a>
              </>}
            </div>
          </div>
        </div>
      </nav>
    </header>
  </>;
}

export function SiteFooter() {
  return <>
    <section className="newsletter-section bg-slate-50! py-5 text-center dark:bg-slate-900!">
      <div className="container">
        <h2 className="h3">{translate('Stay Ahead with GIS, Spatial Analysis & Smarter Spatial Decisions')}</h2>
        <p>{translate('Free GIS resources, spatial analysis tutorials, Python workflows, and real-world planning case studies.')}</p>
        <a href="https://t.me/tisavista" className="me-3 fs-4 text-slate-700! dark:text-slate-200!" aria-label="Telegram"><i aria-hidden="true" className="bi bi-telegram" /></a>
        <a href="https://www.instagram.com/tisavista" className="me-3 fs-4 text-slate-700! dark:text-slate-200!" aria-label="Instagram"><i aria-hidden="true" className="bi bi-instagram" /></a>
        <a href="https://www.linkedin.com/company/tisavista" className="fs-4 text-slate-700! dark:text-slate-200!" aria-label="LinkedIn"><i aria-hidden="true" className="bi bi-linkedin" /></a>
      </div>
    </section>
    <footer className="bg-slate-900 py-5 text-slate-100">
      <div className="container">
        <p className="fw-bold">TisaVista</p>
        <p>{translate('Spatial Intelligence for Planning & Decision Support')}</p>
        <small>© {new Date().getFullYear()} TisaVista</small>
      </div>
    </footer>
  </>;
}
