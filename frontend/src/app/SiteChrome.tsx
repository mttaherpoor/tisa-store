import { BookOpen, ChevronDown, CircleUserRound, GraduationCap, House, Info, Camera, Briefcase, Send, LogIn, LogOut, Mail, Map, Menu, Newspaper, Package, ShoppingCart, X, type LucideIcon } from 'lucide-react';
import { storefrontLocale, translate } from '../shared/i18n';
import { useEffect, useState } from 'react';
import { formatLocalizedNumber } from '../shared/catalog';
import { cartCountChanged } from '../shared/api/account-api';
import { useAccountProfile } from '../features/account/AccountPanel';
import { ThemeControl } from './ThemeControl';
import { CourseSearch } from '../features/products/CourseSearch';
import { useSiteSettings } from '../shared/site-settings';

const socialIcons: Record<string, LucideIcon> = { telegram: Send, instagram: Camera, linkedin: Briefcase };
const site = '/';
const links = [
  ['', 'Home', House],
  ['courses/', 'Courses', GraduationCap, 'card-course'],
  ['learning/', 'Learning Paths', Map, 'card-learning'],
  ['blog/', 'Blog', Newspaper, 'card-blog'],
  ['aboutus/', 'About Us', Info],
  ['contactus/', 'Contact Us', Mail],
] as const;
type HeaderContext = { accountName?: string; accountImage?: string; cartCount?: string | number; freeResources?: string };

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
    {count !== undefined && <span data-cart-count className="rounded-full bg-blue-700 px-1.5 text-xs leading-5 text-white dark:bg-sky-300 dark:text-slate-950">{formatLocalizedNumber(count, storefrontLocale())}</span>}
    <span role="tooltip" aria-hidden="true" className="pointer-events-none absolute start-1/2 top-full z-30 mt-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900! px-2 py-1 text-xs text-white! shadow-sm [visibility:hidden] group-hover/nav-link:[visibility:visible] group-focus-visible/nav-link:[visibility:visible] rtl:translate-x-1/2 pointer-fine:min-[992px]:block dark:bg-slate-100! dark:text-slate-900!">
      {label}
    </span>
  </a>;
}

function AccountAvatar({ src }: { src?: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <CircleUserRound size={20} aria-hidden="true" />;
  return <img src={src} alt="" className="size-7 shrink-0 rounded-full object-cover" onError={() => setFailed(true)} />;
}

export function SiteHeader({ host, context = host.dataset }: { host: HTMLElement; context?: HeaderContext }) {
  const [open, setOpen] = useState(false);
  const { data: settings } = useSiteSettings();
  const name = storefrontLocale().startsWith('fa') ? settings?.site_name : settings?.site_name_en;
  const { cartCount, freeResources } = context;
  // Observe profile edits without fetching the profile on every page.
  const { data: profile } = useAccountProfile(false);
  const accountName = profile
    ? [profile.first_name, profile.last_name].join(' ').trim() || profile.mobile
    : context.accountName;
  const accountImage = profile ? profile.profile_image : context.accountImage;
  const [updatedCartCount, setUpdatedCartCount] = useState<number>();
  useEffect(() => {
    const update = (event: Event) => setUpdatedCartCount((event as CustomEvent<number>).detail);
    window.addEventListener(cartCountChanged, update);
    return () => window.removeEventListener(cartCountChanged, update);
  }, []);
  const MenuIcon = open ? X : Menu;
  const path = location.pathname;
  const showSearch = path !== '/courses/' && !/^\/accounts\/login\//.test(path);
  return <>
    <div className="bg-slate-900 py-2 text-center text-sm text-slate-100"><div className="site-container">
      {translate('Free GIS Resources • ArcGIS Academy • Python for GIS • PostGIS • Spatial Decision Support')}
    </div></div>
    <header className="bg-white! shadow-sm dark:bg-slate-900!">
      <nav className="site-container py-3" aria-label={translate('Main navigation')}>
        <div className="flex flex-wrap items-center justify-between gap-2 min-[992px]:flex-nowrap">
          <a className="flex min-w-0 max-w-[calc(100%-5.75rem)] items-center gap-2 text-slate-950 no-underline min-[992px]:max-w-80 dark:text-slate-100" href={site}>
            {/* The source logo has an opaque, near-white background. Fade that matte in dark mode. */}
            <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
              <filter id="navbar-logo-dark" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -2 -2 -2 0 5.65" />
                <feComponentTransfer>
                  <feFuncR type="linear" slope=".74" intercept=".26" />
                  <feFuncG type="linear" slope=".74" intercept=".26" />
                  <feFuncB type="linear" slope=".74" intercept=".26" />
                </feComponentTransfer>
                <feComposite in2="SourceGraphic" operator="in" />
              </filter>
            </svg>
            <img src={settings?.logo || "/static/images/logo.png"} width={64} height={58} className={`h-auto w-12 shrink-0 min-[992px]:w-16 ${settings?.logo_dark ? "dark:hidden" : "mix-blend-multiply dark:mix-blend-normal dark:[filter:url(#navbar-logo-dark)]"}`} alt="" />
            {settings?.logo_dark && <img src={settings.logo_dark} width={64} height={58} className="hidden h-auto w-12 shrink-0 min-[992px]:w-16 dark:block" alt="" />}
            <span className="truncate text-xl sm:text-2xl">{name || "TisaVista"}</span>
          </a>
          <div className="flex shrink-0 items-center gap-2 min-[992px]:order-last">
            <ThemeControl />
            <button type="button" className="grid size-10 place-items-center rounded-lg border border-slate-200 text-slate-700 min-[992px]:hidden dark:border-slate-700 dark:text-slate-200" aria-controls="mainNavbar" aria-expanded={open} aria-label={translate('Toggle navigation')} onClick={() => setOpen(value => !value)}>
              <MenuIcon size={22} aria-hidden="true" />
            </button>
          </div>
          <div className="site-navigation-menu w-full border-t border-slate-200 pt-2 min-[992px]:w-auto min-[992px]:flex-1 min-[992px]:items-center min-[992px]:border-0 min-[992px]:pt-0 dark:border-slate-700" data-open={open} id="mainNavbar">
            <ul className="mb-2 flex list-none flex-col gap-1 p-0 min-[992px]:mx-auto min-[992px]:mb-0 min-[992px]:flex-row">
              {links.map(([path, label, icon, palette]) => <li key={path}>
                <NavLink href={site + path} label={translate(label)} icon={icon} current={location.pathname === site + path} palette={palette} />
              </li>)}
              <li><NavLink href={freeResources || site + 'blog/'} label={translate('Free Resources')} icon={BookOpen} palette="card-blog" /></li>
            </ul>
            <div className="flex flex-wrap items-center gap-1">
              <NavLink href={site + 'cart/'} label={translate('Shopping cart')} icon={ShoppingCart} count={updatedCartCount ?? (Number(cartCount) || 0)} />
              {accountName ? <details className="group relative" onBlur={event => {
                if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
              }} onKeyDown={event => {
                if (event.key === 'Escape' && event.currentTarget.open) {
                  event.currentTarget.open = false;
                  event.currentTarget.querySelector('summary')?.focus();
                }
              }}>
                <summary className="account-menu-trigger">
                  <AccountAvatar key={accountImage} src={accountImage} />
                  <bdi className="max-w-48 truncate" title={accountName}>{accountName}</bdi>
                  <ChevronDown size={16} aria-hidden="true" />
                </summary>
                <ul className="account-menu site-panel">
                  {([
                    ['accounts/profile/', 'Profile', CircleUserRound],
                    ['accounts/profile/#orders', 'Orders', Package],
                    ['accounts/logout/', 'Logout', LogOut],
                  ] as const).map(([href, label, Icon]) => <li key={href}>
                    <a href={site + href}><Icon size={18} aria-hidden="true" />{translate(label)}</a>
                  </li>)}
                </ul>
              </details> : <>
                <NavLink href={site + 'accounts/login/'} label={translate('Login')} icon={LogIn} />
              </>}
            </div>
          </div>
        </div>
      </nav>
      {showSearch && <div className="site-container pb-3">
        <CourseSearch />
      </div>}
    </header>
  </>;
}

export function SiteFooter({ isHome = false }: { isHome?: boolean }) {
  const { data: settings } = useSiteSettings();
  const social = settings?.social_links.length ? settings.social_links : [
    { label: 'Telegram', url: 'https://t.me/tisavista' },
    { label: 'Instagram', url: 'https://www.instagram.com/tisavista' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/company/tisavista' },
  ];
  useEffect(() => {
    if (!settings?.favicon) return;
    document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.setAttribute('href', settings.favicon);
  }, [settings?.favicon]);
  return <>
    <section className="newsletter-section bg-slate-50! py-5 text-center dark:bg-slate-900!">
      <div className="site-container">
        <h2 className="text-2xl">{translate('Stay Ahead with GIS, Spatial Analysis & Smarter Spatial Decisions')}</h2>
        <p>{translate('Free GIS resources, spatial analysis tutorials, Python workflows, and real-world planning case studies.')}</p>
        {settings?.show_social_links !== false && <div className="flex justify-center gap-4">
          {social.map(link => {
            const Icon = socialIcons[link.label.toLowerCase()];
            return <a key={`${link.label}-${link.url}`} href={link.url} aria-label={link.label} className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-slate-700! dark:text-slate-200!">{Icon ? <Icon size={22} aria-hidden="true" /> : link.label}</a>;
          })}
        </div>}
      </div>
    </section>
    <footer className="bg-slate-900 py-5 text-slate-100">
      <div className="site-container">
        <p className="font-bold">{settings?.site_name_en || "TisaVista"}</p>
        <p>{settings?.footer_description || settings?.site_description || translate('Spatial Intelligence for Planning & Decision Support')}</p>
        {settings?.footer_groups.map(group => <nav key={group.title} aria-label={group.title}><h2 className="font-bold">{group.title}</h2><ul>{group.links.map(link => <li key={`${link.label}-${link.url}`}><a href={link.url}>{link.label}</a></li>)}</ul></nav>)}
        {settings?.support_phone && <p><bdi>{settings.support_phone}</bdi></p>}
        {settings?.support_email && <p><bdi>{settings.support_email}</bdi></p>}
        {settings?.support_telegram && <p><a href={settings.support_telegram}>Telegram</a></p>}
        {settings?.contact_address && <p>{settings.contact_address}</p>}
        {settings?.working_hours && <p>{settings.working_hours}</p>}
        {isHome && <div dangerouslySetInnerHTML={{ __html: "<a referrerpolicy='origin' target='_blank' href='https://trustseal.enamad.ir/?id=681033&Code=WNPcQ2KHHxeHUvKiav9DoB7wbK8QjUaW' aria-label='اعتبارسنجی نماد اعتماد الکترونیکی تیسا ویستا'><img referrerpolicy='origin' src='https://trustseal.enamad.ir/logo.aspx?id=681033&Code=WNPcQ2KHHxeHUvKiav9DoB7wbK8QjUaW' alt='' style='cursor:pointer' code='WNPcQ2KHHxeHUvKiav9DoB7wbK8QjUaW' loading='lazy'></a>" }} />}
        <small>{settings?.copyright_text || `© ${new Date().getFullYear()} TisaVista`}</small>
      </div>
    </footer>
  </>;
}
