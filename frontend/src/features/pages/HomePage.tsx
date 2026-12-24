import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, Map } from 'lucide-react';
import { storefrontLocale, translate } from '../../shared/i18n';
import { HomeSection, useHomeSectionQuery } from '../home/HomeSection';
import { formatLocalizedNumber } from '../../shared/catalog';
import { useSiteSettings } from '../../shared/site-settings';
import { useEffect } from 'react';

const collections = [
  {
    kind: 'learning-paths', id: 'featured-learning-paths', title: 'Learning Path',
    endpoint: '/api/v1/learning-paths/?page_size=3', href: '/learning/', link: 'View All Learning Paths',
    linkHref: '/learning/', palette: 'card-learning', Icon: Map,
  },
  {
    kind: 'products', id: 'professional-courses', title: 'Professional Courses',
    endpoint: '/api/v1/courses/?page_size=3', href: '/courses/', link: 'Explore the Academy',
    linkHref: '/courses/', palette: 'card-course', Icon: GraduationCap,
  },
  {
    kind: 'posts', id: 'free-resources', title: 'Explore Free GIS Resources',
    endpoint: '/api/v1/posts/?page_size=3&free_resources=true', href: '/blog/', link: 'Browse All Free Resources',
    linkHref: '/blog/?free_resources=true', palette: 'card-blog', Icon: BookOpen,
  },
] as const;

const founders = [
  {
    name: 'Dr. Nahid Nematikutenaee', image: 'tisa.webp',
    role: 'Urban Planner, GIS Specialist, Researcher & Educator',
    bio: '20+ years in urban regeneration, spatial analysis and academic teaching.',
  },
  {
    name: 'Mohamad Taher Taherpour', image: 'taher.webp',
    role: 'Backend Developer & Geospatial Systems Engineer',
    bio: 'Expert in Django, PostGIS, spatial databases and building practical geospatial tools.',
  },
];

export function HomePage({ locale = storefrontLocale() }: { locale?: string }) {
  const { data: settings } = useSiteSettings();
  const hero = settings?.hero;
  useEffect(() => {
    if (!settings?.configured) return;
    if (settings.seo_title) {
      document.title = settings.seo_title;
      document.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.setAttribute('content', settings.seo_title);
      document.querySelector<HTMLMetaElement>('meta[name="twitter:title"]')?.setAttribute('content', settings.seo_title);
    }
    if (settings.seo_description) {
      document.querySelector<HTMLMetaElement>('meta[name="description"]')?.setAttribute('content', settings.seo_description);
      document.querySelector<HTMLMetaElement>('meta[property="og:description"]')?.setAttribute('content', settings.seo_description);
      document.querySelector<HTMLMetaElement>('meta[name="twitter:description"]')?.setAttribute('content', settings.seo_description);
    }
    if (settings.default_og_image) document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.setAttribute('content', new URL(settings.default_og_image, location.origin).href);
    document.querySelector<HTMLMetaElement>('meta[name="robots"]')?.setAttribute('content', settings.robots_index_enabled ? 'index, follow' : 'noindex, nofollow');
  }, [settings]);
  const visibleCollections = settings?.sections_configured
    ? settings.sections.flatMap(section => {
        const found = collections.find(item => item.kind === section.section_key);
        return found ? [{ ...found, title: section.title || found.title }] : [];
      })
    : collections;
  const courses = useHomeSectionQuery('products', collections[1].endpoint, locale);
  const resources = useHomeSectionQuery('posts', collections[2].endpoint, locale);
  const language = locale.startsWith('fa') ? 'fa' : 'en';
  const t = (message: string) => translate(message, locale);
  const count = (value: number | undefined) => value === undefined ? '—' : formatLocalizedNumber(value, language);
  const Arrow = language === 'fa' ? ArrowLeft : ArrowRight;
  const stats = [
    [`${count(20)}+ ${t('Years')}`, t('Urban Planning & GIS')],
    [count(courses.data?.count), t('Professional Courses')],
    [count(resources.data?.count), t('Free Resources')],
    [t('Project-Based'), t('Learning Approach')],
  ];

  return <div className="home-page">
    {settings?.show_hero !== false && <section className="hero">
      {(hero?.desktop_image || hero?.mobile_image) && <picture className="absolute inset-0 -z-10"><source media="(max-width: 768px)" srcSet={hero.mobile_image || hero.desktop_image || undefined} /><img src={hero.desktop_image || "/static/images/hero.webp"} alt="" className="size-full object-cover" /></picture>}
      <div className="hero__overlay absolute inset-0 -z-10" aria-hidden="true" />
      <div className="site-container relative z-10 w-full rtl:max-w-none rtl:lg:ps-10">
        <div className="w-full max-w-[650px] py-[70px] text-start me-auto max-md:max-w-full max-md:pt-[90px] max-md:pb-[60px]">
          <h1 className="hero__title">
            {hero ? hero.title : t('Spatial Intelligence for Urban Planning,')}<br />
            <span className="text-teal-200">{hero ? hero.subtitle : t('GIS & Better Decision Making')}</span>
          </h1>
          <p className="hero__description">
            {hero ? hero.description : t('Master GIS, Spatial Analysis, Python for GIS and Spatial Decision Support through real-world urban projects, professional workflows and practical datasets.')}
          </p>
          <div className="hero__actions">
            {(!hero || (hero.primary_button_url && hero.primary_button_label)) && <a href={hero?.primary_button_url || "/courses/"} className="site-button hero__button hero__button--primary">
              {hero ? hero.primary_button_label : t('Explore Academy')}
            </a>}
            {(!hero || (hero.secondary_button_url && hero.secondary_button_label)) && <a href={hero?.secondary_button_url || "/blog/?free_resources=true"} className="site-button hero__button hero__button--secondary">
              {hero ? hero.secondary_button_label : t('Start with Free Resources')}
            </a>}
          </div>
        </div>
      </div>
    </section>}

    {settings?.show_banners !== false && settings?.banners.length ? <div className="site-container grid gap-4 py-6">
      {settings.banners.map((banner, index) => <article key={`${banner.title}-${index}`} className="site-panel overflow-hidden p-4">
        {(banner.desktop_image || banner.mobile_image) && <picture><source media="(max-width: 768px)" srcSet={banner.mobile_image || banner.desktop_image || undefined} /><img src={banner.desktop_image || banner.mobile_image || undefined} alt="" loading="lazy" className="max-h-80 w-full object-cover" /></picture>}
        <h2 className="text-xl font-bold">{banner.title}</h2><p>{banner.description}</p>
        {banner.target_url && <a href={banner.target_url}>{banner.title}</a>}
      </article>)}
    </div> : null}

    <div className="site-container">
      <div className="home-stats">
        {stats.map(([value, label]) => <div key={label} className="min-w-0 px-3 py-4 sm:px-5">
          <p className="mb-1 text-xl font-extrabold text-teal-800 dark:text-teal-300 sm:text-2xl">{value}</p>
          <p className="mb-0 text-sm text-slate-600 dark:text-slate-300">{label}</p>
        </div>)}
      </div>

      <div className="home-collections">
        {visibleCollections.filter(item => item.kind !== 'products' || settings?.show_featured_products !== false).map(({ kind, id, title, endpoint, href, link, linkHref, palette, Icon }) => (
          <section key={kind} aria-labelledby={id} className={`home-collection ${palette}`}>
            <div className="home-section-heading">
              <div className="flex min-w-0 items-center gap-3">
                <span className="home-section-icon card-badge"><Icon size={21} aria-hidden="true" /></span>
                <h2 id={id} className="home-heading">{t(title)}</h2>
              </div>
              <a href={linkHref} className="site-button home-collection-link">
                <span>{t(link)}</span><Arrow size={16} aria-hidden="true" />
              </a>
            </div>
            <HomeSection kind={kind} endpoint={endpoint} detailBase={href} locale={locale} icon={Icon} />
          </section>
        ))}
      </div>
    </div>

    <section className="home-story">
      <div className="site-container">
        <h2 className="home-heading">{t('From University Classrooms to Real Urban Projects')}</h2>
        <p className="mt-4 max-w-3xl leading-loose text-slate-600 dark:text-slate-300">
          {t('TisaVista was founded by urban planners and GIS specialists with over 20 years of combined experience in research, university teaching, large-scale urban regeneration projects (including URBiNAT - Horizon 2020), and spatial decision-making.')}
        </p>
        <h3 className="mb-4 mt-7 text-lg font-bold">{t('Meet the Founders')}</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {founders.map(({ name, image, role, bio }) => <div key={name} className="site-panel flex items-start gap-4 p-4 sm:p-5">
            <img src={`/static/images/team/${image}`} alt="" loading="lazy" width="72" height="72" className="size-14 shrink-0 rounded-full object-cover sm:size-[72px]" />
            <div className="min-w-0">
              <h4 className="mb-1 font-bold"><bdi>{name}</bdi></h4>
              <p className="mb-2 text-sm font-medium text-teal-800 dark:text-teal-300">{t(role)}</p>
              <p className="mb-0 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t(bio)}</p>
            </div>
          </div>)}
        </div>
      </div>
    </section>

    <div className="site-container">
      <section className="home-faq">
        <h2 className="home-heading">{t('Frequently Asked Questions')}</h2>
        <HomeSection kind="faqs" endpoint="/api/v1/faqs/?page_size=100" detailBase="/" locale={locale} />
      </section>
      <section className="home-cta">
        <div>
          <h2 className="mb-2 text-xl font-bold sm:text-2xl">{t('Start Building Professional GIS Skills Today')}</h2>
          <p className="mb-0 max-w-2xl text-sm leading-relaxed text-slate-200">{t('Learn GIS, Spatial Analysis, Python for GIS and Spatial Decision Support through practical projects.')}</p>
        </div>
        <a href="/courses/" className="site-button home-primary shrink-0">{t('Explore the Academy')}</a>
      </section>
    </div>
  </div>;
}
