import { BookOpen, CircleUserRound, GraduationCap, House, Info, LogIn, LogOut, Mail, Map, Menu, Newspaper, Package, ShoppingCart, UserRoundPlus, X, type LucideIcon } from 'lucide-react';
import { translate } from '../shared/i18n';
import { useState } from 'react';
import { ThemeControl } from './ThemeControl';
import { CourseSearch } from '../features/products/CourseSearch';

const site = '/';
const links = [
  ['', 'Home', House],
  ['courses/', 'Academy', GraduationCap, 'card-course'],
  ['learning/', 'Learning Paths', Map, 'card-learning'],
  ['blog/', 'Blog', Newspaper, 'card-blog'],
  ['aboutus/', 'About Us', Info],
  ['contactus/', 'Contact Us', Mail],
] as const;
type HeaderContext = { accountName?: string; cartCount?: string | number; freeResources?: string };

function NavLink({ href, label, icon: Icon, current, count, palette }: {
  href: string; label: string; icon: LucideIcon; current?: boolean; count?: number; palette?: string;
}) {
  return <a
    href={href}
    aria-label={label}
    aria-current={current ? 'page' : undefined}
    className={`group/nav-link relative inline-flex min-h-11 items-center gap-2 rounded-xl px-2.5 text-sm font-medium text-slate-700! no-underline! hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-800! dark:text-slate-200! dark:hover:bg-slate-800 dark:focus-visible:outline-sky-300 dark:aria-[current=page]:bg-slate-800 dark:aria-[current=page]:text-sky-300! ${palette ? `nav-accent ${palette}` : ''}`}
  >
    <Icon size={20} className={palette ? 'card-icon' : undefined} aria-hidden="true" />
    <span className={`pointer-fine:min-[992px]:sr-only ${palette && current ? 'card-icon' : ''}`}>{label}</span>
    {!!count && <span className="rounded-full bg-blue-700 px-1.5 text-xs leading-5 text-white dark:bg-sky-300 dark:text-slate-950">{count}</span>}
    <span role="tooltip" aria-hidden="true" className="pointer-events-none absolute start-1/2 top-full z-30 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900! px-2 py-1 text-xs text-white! shadow-sm [visibility:hidden] group-hover/nav-link:[visibility:visible] group-focus-visible/nav-link:[visibility:visible] rtl:translate-x-1/2 pointer-fine:min-[992px]:block dark:bg-slate-100! dark:text-slate-900!">
      {label}
    </span>
  </a>;
}

export function SiteHeader({ host, context = host.dataset }: { host: HTMLElement; context?: HeaderContext }) {
  const [open, setOpen] = useState(false);
  const { accountName, cartCount, freeResources } = context;
  const MenuIcon = open ? X : Menu;
  const path = location.pathname;
  const showSearch = path !== '/courses/' && !/^\/accounts\/(login|signup|password\/reset|confirm-email)\//.test(path);
  return <>
    <div className="bg-slate-900 py-2 text-center text-sm text-slate-100"><div className="container">
      {translate('Free GIS Resources • ArcGIS Academy • Python for GIS • PostGIS • Spatial Decision Support')}
    </div></div>
    <header className="bg-white! shadow-sm dark:bg-slate-900!">
      <nav className="container navbar navbar-expand-lg py-3" aria-label={translate('Main navigation')}>
        <div className="container-fluid p-0">
          <a className="navbar-brand d-flex align-items-center" href={site}>
            {/* The source logo has an opaque, near-white background. Fade that matte in dark mode. */}
            <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
              <filter id="navbar-logo-dark" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -2 -2 -2 0 5.65" />
                <feComponentTransfer>
                  <feFuncR type="linear" slope=".74" intercept=".26" />
                  <feFuncG type="linear" slope=".74" intercept=".26" />
                  <feFuncB type="linear" slope=".74" intercept=".26" />
                </feComponentTransfer>
              </filter>
            </svg>
            <img src="/static/images/logo.png" width={64} height={64} className="me-3 dark:[filter:url(#navbar-logo-dark)]" alt="" />
            <span className="fs-3 tv-brand">TisaVista</span>
          </a>
          <div className="order-lg-last ms-auto! flex shrink-0 items-center gap-2 lg:ms-3!">
            <ThemeControl />
            <button type="button" className="navbar-toggler text-slate-700! dark:text-slate-200!" aria-controls="mainNavbar" aria-expanded={open} aria-label={translate('Toggle navigation')} onClick={() => setOpen(value => !value)}>
              <MenuIcon size={22} aria-hidden="true" />
            </button>
          </div>
          <div className="navbar-collapse site-navigation-menu" data-open={open} id="mainNavbar">
            <ul className="navbar-nav me-auto mb-2 mb-lg-0 gap-1">
              {links.map(([path, label, icon, palette]) => <li key={path}>
                <NavLink href={site + path} label={translate(label)} icon={icon} current={location.pathname === site + path} palette={palette} />
              </li>)}
              <li><NavLink href={freeResources || site + 'blog/'} label={translate('Free Resources')} icon={BookOpen} palette="card-blog" /></li>
            </ul>
            <div className="d-flex flex-wrap align-items-center gap-1">
              <NavLink href={site + 'cart/'} label={translate('Shopping cart')} icon={ShoppingCart} count={Number(cartCount)} />
              {accountName ? <details>
                <summary className="cursor-pointer rounded-xl px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800">
                  <CircleUserRound size={20} className="me-1 inline-block" aria-hidden="true" />{accountName}
                </summary>
                <ul className="list-unstyled mb-0">
                  <li><NavLink href={site + 'accounts/profile/'} label={translate('Profile')} icon={CircleUserRound} /></li>
                  <li><NavLink href={site + 'accounts/profile/#orders'} label={translate('Orders')} icon={Package} /></li>
                  <li><NavLink href={site + 'accounts/logout/'} label={translate('Logout')} icon={LogOut} /></li>
                </ul>
              </details> : <>
                <NavLink href={site + 'accounts/login/'} label={translate('Login')} icon={LogIn} />
                <NavLink href={site + 'accounts/signup/'} label={translate('Sign up')} icon={UserRoundPlus} />
              </>}
            </div>
          </div>
        </div>
      </nav>
      {showSearch && <div className="container pb-3">
        <CourseSearch />
      </div>}
    </header>
  </>;
}

export function SiteFooter() {
  return <>
    <section className="newsletter-section bg-slate-50! py-5 text-center dark:bg-slate-900!">
      <div className="container">
        <h2 className="h3">{translate('Stay Ahead with GIS, Spatial Analysis & Smarter Spatial Decisions')}</h2>
        <p>{translate('Free GIS resources, spatial analysis tutorials, Python workflows, and real-world planning case studies.')}</p>
        <div className="flex justify-center gap-4">
          <a href="https://t.me/tisavista" className="inline-flex h-11 w-11 items-center justify-center fs-4 text-slate-700! dark:text-slate-200!" aria-label="Telegram"><i aria-hidden="true" className="bi bi-telegram" /></a>
          <a href="https://www.instagram.com/tisavista" className="inline-flex h-11 w-11 items-center justify-center fs-4 text-slate-700! dark:text-slate-200!" aria-label="Instagram"><i aria-hidden="true" className="bi bi-instagram" /></a>
          <a href="https://www.linkedin.com/company/tisavista" className="inline-flex h-11 w-11 items-center justify-center fs-4 text-slate-700! dark:text-slate-200!" aria-label="LinkedIn"><i aria-hidden="true" className="bi bi-linkedin" /></a>
        </div>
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
