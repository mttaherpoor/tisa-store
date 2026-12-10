import { translate } from '../shared/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { HomePage } from '../features/pages/HomePage';

const origin = 'https://storefront-origin.invalid';
const themeBootstrap = `(() => {
  let preference;
  try { preference = localStorage.getItem('tisa-theme'); } catch {}
  const dark = preference === 'dark' ||
    (preference !== 'light' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.bsTheme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#020617' : '#f1f5f9';
})();`;

type Assets = { file: string; css?: string[] };

export function renderHomeDocument(locale: 'en' | 'fa', assets: Assets) {
  const fa = locale === 'fa';
  const title = translate('TisaVista | Spatial Intelligence for Planning & Decision Support', locale);
  const description = translate('Learn GIS, Python, spatial analysis and urban planning through practical projects.', locale);
  return renderToString(<html lang={locale} dir={fa ? 'rtl' : 'ltr'}>
    <head>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="robots" content="index, follow" />
      <meta name="theme-color" content="#f1f5f9" />
      <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:locale" content={fa ? 'fa_IR' : 'en_US'} />
      <meta property="og:site_name" content="TisaVista" />
      <meta property="og:image" content={`${origin}/static/images/og-cover.webp`} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <link rel="canonical" href={`${origin}/`} />
      <link rel="icon" href="/static/images/favicon.png" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/vazirmatn@5.0.18/index.css" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" />
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.css" />
      <link rel="stylesheet" href="/static/css/style.css" />
      {assets.css?.map(file => <link key={file} rel="stylesheet" href={`/static/home/${file}`} />)}
      <script type="module" src={`/static/home/${assets.file}`} />
    </head>
    <body className="bg-slate-100! text-slate-900! dark:bg-slate-950! dark:text-slate-100!">
      <a className="visually-hidden-focusable" href="#main-content">{translate('Skip to content', locale)}</a>
      <div id="site-header" data-free-resources="/blog/?free_resources=true" />
      <div id="home-notices" />
      <main id="main-content">
        <div id="react-page" data-page="home" data-prerendered="" className="tisa-home">
          <QueryClientProvider client={new QueryClient()}><HomePage locale={locale} /></QueryClientProvider>
        </div>
        <noscript><p className="container py-3">{translate('Enable JavaScript to see the latest catalogue content.', locale)}</p></noscript>
      </main>
      <div id="site-footer" />
    </body>
  </html>);
}
