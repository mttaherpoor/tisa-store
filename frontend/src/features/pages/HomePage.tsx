import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, Map } from 'lucide-react';
import { storefrontLocale, translate } from '../../shared/i18n';
import { HomeSection, useHomeSectionQuery } from '../home/HomeSection';
import { formatLocalizedNumber } from '../../shared/catalog';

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
    <section className="hero">
      <div className="hero__overlay absolute inset-0 -z-10" aria-hidden="true" />
      <div className="site-container relative z-10 w-full rtl:max-w-none rtl:lg:ps-10">
        <div className="w-full max-w-[650px] py-[70px] text-start me-auto max-md:max-w-full max-md:pt-[90px] max-md:pb-[60px]">
          <h1 className="hero__title">
            {t('Spatial Intelligence for Urban Planning,')}<br />
            <span className="text-teal-200">{t('GIS & Better Decision Making')}</span>
          </h1>
          <p className="hero__description">
            {t('Master GIS, Spatial Analysis, Python for GIS and Spatial Decision Support through real-world urban projects, professional workflows and practical datasets.')}
          </p>
          <div className="hero__actions">
            <a href="/courses/" className="site-button hero__button hero__button--primary">
              {t('Explore Academy')}
            </a>
            <a href="/blog/?free_resources=true" className="site-button hero__button hero__button--secondary">
              {t('Start with Free Resources')}
            </a>
          </div>
        </div>
      </div>
    </section>

    <div className="site-container">
      <div className="home-stats">
        {stats.map(([value, label]) => <div key={label} className="min-w-0 px-3 py-4 sm:px-5">
          <p className="mb-1 text-xl font-extrabold text-teal-800 dark:text-teal-300 sm:text-2xl">{value}</p>
          <p className="mb-0 text-sm text-slate-600 dark:text-slate-300">{label}</p>
        </div>)}
      </div>

      <div className="home-collections">
        {collections.map(({ kind, id, title, endpoint, href, link, linkHref, palette, Icon }) => (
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
